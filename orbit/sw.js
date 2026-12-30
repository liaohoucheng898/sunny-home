// 星轨相逢的直连版和旧图标共用更新逻辑，各自保留入口缓存。
const sunny=false,tablet=self.registration.scope.endsWith('/star/'),orbit=!tablet
// 每个入口只读取自己的缓存；兼容 V42/V44、最早的平板页和直连版。
const home=self.registration.scope
const file=sunny?'play44.html':tablet?'start.html':'index.html'
const cacheName=(sunny?'sunny-parts:':'orbit-quick:')+home
const slot=home+(sunny?file:'')
const entries=new Set(sunny?['','index.html','start','start.html','v42','v42.html','play44','play44.html','update.html']:['','start.html','index.html'])
const icons=new Set(sunny?['sunny.svg','sunny-180.png','sunny-192.png','sunny-512.png','sunny44.webmanifest','sunny.webmanifest','portal44.png','ipad44.html']:['star.webmanifest','orbit.webmanifest','star-180.png','star-192.png','star-512.png'])
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))

async function previous(){
 try{
  const current=await caches.match(slot,{cacheName})
  if(current||orbit)return current
  if(sunny){
   const older=await caches.match(home+'play44.html')
   if(older)return older
  }
  return caches.match(home+'start.html')
 }catch{return null}
}
async function navigate(request,url,path){
 const saved=await previous()
 if(saved&&url.searchParams.has('saved'))return saved
 const build=url.searchParams.get('release')
 // 带自动检查的页面可以直接从本机起步，再由它检查清单。老缓存从原址重新取入口。
 if(saved&&saved.headers.get('X-Game-Loader')==='auto'&&!build&&path!=='update.html'&&!url.searchParams.has('update'))return saved
 const target=new URL(file,home)
 target.searchParams.set('release',build||String(Date.now()))
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),12000)
 try{
  const res=await fetch(target,{cache:'no-store',credentials:'omit',signal:controller.signal})
  if(!res.ok||res.redirected)throw Error('入口不可用')
  const body=await res.text()
  const actual=body.match(sunny?/<meta name="sunny-build" content="([a-f0-9]+)"/:/<meta name="orbit-release" content="([a-f0-9]+)"/)
  if(!actual||(build&&actual[1]!==build)||!body.trim().endsWith(sunny?'<!--sunny-end-->':'</html>'))throw Error('入口尚未同步')
  return new Response(body,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})
 }catch{
  // 只有游戏已经成功启动后，页面自身才会替换离线入口。
  return saved||fetch(request)
 }finally{clearTimeout(timer)}
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url),full=url.origin+url.pathname
 if(request.method!=='GET'||!full.startsWith(home))return
 const path=full.slice(home.length)
 if(request.mode==='navigate'&&entries.has(path)){
  event.respondWith(navigate(request,url,path))
  return
 }
 const icon=path==='ipad44'?'ipad44.html':path
 if(!icons.has(icon))return
 event.respondWith((async()=>{
  const saved=await caches.match(home+icon,{cacheName}).catch(()=>null)
  if(!saved)return fetch(request)
  if(icon!=='ipad44.html')return saved
  try{
   const res=await fetch(request,{cache:'no-cache'})
   if(res.ok)return res
  }catch{}
  return saved
 })())
})
