import {defineConfig} from 'vite';
const headers={
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'X-Frame-Options':'DENY'
};
export default defineConfig({
  build:{assetsInlineLimit:0},
  server:{host:'127.0.0.1',fs:{strict:true,deny:['.env','.env.*','*.{crt,pem,key}','**/.git/**','**/test/**','**/examples/**','**/*.md']}},
  preview:{host:'127.0.0.1',headers},
  plugins:[{name:'static-security-headers',generateBundle(){
    this.emitFile({type:'asset',fileName:'_headers',source:'/*\n'+Object.entries(headers).map(([k,v])=>'  '+k+': '+v).join('\n')+'\n'});
  }}]
});
