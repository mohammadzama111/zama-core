/* Secrets sirf Vercel env se aate hain - repo me koi fallback value nahi (27 Dec: fallbacks hata diye).
   Env na mile to yahan saaf line log hoti hai; chup-chaap koi purani key istemal nahi hoti. */
for(const k of ['CORE_GATE_SECRET','CORE_KEY','SHELL_KEY']){
  if(!process.env[k])console.error('api/app: env missing: '+k);
}
module.exports=require('../server.js');

