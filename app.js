const $=s=>document.querySelector(s)
const note=t=>$('#notice').textContent=t
const preview=$('#preview')
let generation=0
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
  const update=()=>$('#state').textContent=navigator.onLine?'Đã lưu trên thiết bị':'Ngoại tuyến'
  update();window.ononline=window.onoffline=update
 }).catch(()=>$('#state').textContent='Không lưu được bản ngoại tuyến')
}else $('#state').textContent='Chỉ trực tuyến'
async function copy(value){
 if(!value)return note('Nhập yêu cầu trước.')
 try{await navigator.clipboard.writeText(value);note('Đã sao chép. Dán vào ChatGPT và gửi.')}
 catch{window.prompt('Sao chép nội dung này',value)}
}
$('#activate').onclick=()=>copy(setupPrompt)
$('#copy').onclick=()=>copy($('#request').value.trim())
function parse(){
 const text=$('#reply').value.trim()
 $('#kind').textContent='Kết quả'
 $('pre').textContent=''
 if(!text)return
 try{
  const r=readReply(text)
  $('#kind').textContent=r.type.toUpperCase()
  $('pre').textContent=r.action?JSON.stringify(r.action):r.text
 }catch{$('pre').textContent='JSON chưa hoàn chỉnh hoặc sai định dạng.'}
}
$('#reply').oninput=parse
$('#read').onclick=async()=>{
 try{$('#reply').value=await navigator.clipboard.readText();parse()}
 catch{note('Trình duyệt chưa cho phép đọc clipboard. Dán trực tiếp vào ô phản hồi.');$('#reply').focus()}
}
function clearImage(){
 generation++
 if(preview.src)URL.revokeObjectURL(preview.src)
 preview.removeAttribute('src')
 preview.hidden=$('#size').hidden=true
}
async function choose(file){
 if(!file)return
 clearImage()
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)return note('Ảnh không hợp lệ hoặc lớn hơn 20 MB.')
 const version=generation
 note('Đang xử lý trên thiết bị…')
 try{
  const bitmap=await createImageBitmap(file)
  const scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height))
  const c=document.createElement('canvas')
  c.width=Math.max(1,Math.round(bitmap.width*scale))
  c.height=Math.max(1,Math.round(bitmap.height*scale))
  const ctx=c.getContext('2d')
  ctx.drawImage(bitmap,0,0,c.width,c.height)
  bitmap.close()
  const [{default:init},{defaultOptions}]=await Promise.all([import('./webp_enc.js'),import('./meta.js')])
  const wasm=await init()
  if(version!==generation)return
  const bytes=wasm.encode(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,{...defaultOptions,quality:88,method:2})
  if(!bytes?.length)throw Error()
  preview.src=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
  $('#size').textContent='WebP · '+c.width+' × '+c.height+' · '+Math.ceil(bytes.length/1024)+' KB'
 }catch{
  if(version!==generation)return
  preview.src=URL.createObjectURL(file)
  $('#size').textContent='Không nén được. Đang dùng ảnh gốc.'
 }
 preview.hidden=$('#size').hidden=false
 note('Kéo ảnh bên dưới sang ChatGPT hoặc dùng ảnh gốc trong tab đó.')
}
$('input').onchange=e=>choose(e.target.files[0])
document.onpaste=e=>{if(e.clipboardData.files.length)choose(e.clipboardData.files[0])}
document.ondragover=e=>{if(e.dataTransfer.files.length||e.dataTransfer.types.includes('Files'))e.preventDefault()}
document.ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();choose(e.dataTransfer.files[0])}}
$('#clear').onclick=()=>{clearImage();$('input').value=$('#request').value=$('#reply').value='';parse();note('Đã xóa dữ liệu trên trang.')}
