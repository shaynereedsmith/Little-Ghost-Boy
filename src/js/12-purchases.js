/* ---------- in-app purchase: Remove ads ----------
   One non-consumable product (NOADS_ID), bought through @capgo/native-purchases (StoreKit 2 on iPhone, Google Play
   Billing on Android). Owning it makes every ad reward free: watchAd hands the reward over at once. The daily limits
   (like 5 ad lives a day) still apply, so the game's balance is the same, just without the wait.
   The entitlement has its own key (lgb-noads-v1), so it holds even in boss fights (where saveMeta is off), and the
   store is asked again at launch (Store.init) and by Restore purchases. It's never taken away locally, so a player
   who's offline or between store answers is never shown ads they paid to skip.
   The web build has no store: the shop says it's in the apps. ?iap=test simulates buying, for trying it on the
   playtest site. Shayne creates the product in App Store Connect and Google Play Console with exactly this id
   (non-consumable / one-time); the price shown comes from the store. */
const NOADS_ID='com.shaynereedsmith.littleghostboy.noads',NOADS_KEY='lgb-noads-v1';
let noAds=storeGet(NOADS_KEY)==='1';
const adFree=()=>noAds;
const Store=(()=>{
  const plugin=()=>{const C=window.Capacitor;return C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.NativePurchases||null;};
  const test=new URLSearchParams(location.search).get('iap')==='test';
  let price='';
  const grant=()=>{noAds=true;storeSet(NOADS_KEY,'1');updHud();};
  // Android reports a purchaseState ("PURCHASED" or "1"; "PENDING" isn't paid yet); iOS lists only what's owned
  const owns=list=>(list||[]).some(t=>t.productIdentifier===NOADS_ID&&(t.purchaseState==null||t.purchaseState==='PURCHASED'||t.purchaseState==='1'));
  async function init(){
    const p=plugin();if(!p)return;
    try{const r=await p.getProducts({productIdentifiers:[NOADS_ID],productType:'inapp'});const pr=r&&r.products&&r.products[0];if(pr)price=pr.priceString||'';}catch(e){}
    try{const r=await p.getPurchases({productType:'inapp'});if(owns(r&&r.purchases))grant();}catch(e){}
  }
  const available=()=>!!plugin()||test;
  // 'ok' | 'cancelled' | 'failed' | 'unavailable'
  async function buy(){
    const p=plugin();
    if(!p){if(test){grant();return 'ok';}return 'unavailable';}
    try{
      const r=await p.purchaseProduct({productIdentifier:NOADS_ID,productType:'inapp',quantity:1});
      if(r&&r.transactionId){grant();return 'ok';}
      return 'failed';
    }catch(e){return /cancel/i.test(String(e&&(e.code||e.message)||''))?'cancelled':'failed';}
  }
  // 'ok' | 'none' | 'failed' | 'unavailable'
  async function restore(){
    const p=plugin();
    if(!p)return test?(noAds?'ok':'none'):'unavailable';
    try{
      await p.restorePurchases();
      const r=await p.getPurchases({productType:'inapp'});
      if(owns(r&&r.purchases)){grant();return 'ok';}
      return 'none';
    }catch(e){return 'failed';}
  }
  return {init,available,buy,restore,price:()=>price};
})();
// a little pixel TV with a red slash through it (a placeholder until Shayne draws one)
function noAdsIcon(){
  const c=document.createElement('canvas');c.width=c.height=16;c.style.cssText='width:32px;height:32px;image-rendering:pixelated';
  const g=c.getContext('2d'),f=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  f('#5a3d8a',1,3,14,10);f('#9fe6ee',3,5,10,6);f('#5a3d8a',5,13,2,2);f('#5a3d8a',9,13,2,2);f('#5a3d8a',6,1,1,2);f('#5a3d8a',9,1,1,2);
  for(let i=0;i<14;i++)f('#e0453a',1+i,1+i,2,2);
  return c;
}
// the shop's Remove ads section (openShop)
function noAdsSection(body){
  const h=el('h2');h.textContent='Remove ads';body.appendChild(h);
  const row=el('div','shop-row'),info=el('div'),name=el('div','name'),desc=el('div','desc'),acts=el('div','acts');
  if(adFree()){
    name.textContent='Ads removed ✓';desc.textContent='Thank you! Every ad reward is yours right away.';
  }else{
    name.textContent='No more ad breaks';
    desc.textContent='Every “watch an ad” reward (extra boss tries, doubled prizes, skills and lives) is yours right away. Daily limits stay the same.';
    if(Store.available()){
      const b=smallBtn(Store.price()?`Buy for ${Store.price()}`:'Buy',async()=>{
        b.disabled=true;const r=await Store.buy();
        if(r==='ok'){Snd.play('reward');burstConfetti();openShop('Ads removed. Thank you!');}
        else{b.disabled=false;if(r!=='cancelled')flash('The purchase didn’t go through. Try again in a moment.');}
      },true);
      acts.appendChild(b);
    }else desc.textContent+=' Available in the iPhone and Android apps.';
  }
  info.append(name,desc);row.append(noAdsIcon(),info,acts);body.appendChild(row);
  if(Store.available()&&!adFree()){
    const r=smallBtn('Restore purchases',async()=>{
      r.disabled=true;const res=await Store.restore();
      openShop(res==='ok'?'Ads removed. Your purchase is restored.':res==='none'?'No purchase to restore on this account.':'Couldn’t reach the store. Try again in a moment.');
    });
    r.classList.add('shop-restore');body.appendChild(r);
  }
}
