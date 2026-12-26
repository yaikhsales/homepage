import React, { useState } from 'react';
import { ShoppingCart, Plus, Minus, ArrowLeft, QrCode, MapPin } from 'lucide-react';
import './PhsarMarket.css';
import { useTranslation } from '../translate/TranslationContext';
export const PHSAR_PRODUCTS = [
 {id:'rice',name:'Fragrant jasmine rice',province:'Battambang',seller:'Sophea’s family',unit:'2 kg bag',price:450,category:'Food',art:'🌾',color:'#f4e9cd'},
 {id:'pepper',name:'Kampot black pepper',province:'Kampot',seller:'Dara’s family',unit:'100 g jar',price:350,category:'Food',art:'🫙',color:'#e3eadc'},
 {id:'sugar',name:'Traditional palm sugar',province:'Kampong Speu',seller:'Srey Mom’s family',unit:'500 g pack',price:250,category:'Food',art:'🥥',color:'#f4e0cb'},
 {id:'banana',name:'Crispy banana chips',province:'Kampong Cham',seller:'Sokha’s family',unit:'200 g pack',price:175,category:'Food',art:'🍌',color:'#fbefbb'},
 {id:'mango',name:'Dried sweet mango',province:'Kampong Speu',seller:'Chenda’s family',unit:'200 g pack',price:225,category:'Food',art:'🥭',color:'#ffe2b9'},
 {id:'cashew',name:'Roasted cashew nuts',province:'Kampong Thom',seller:'Vanna’s family',unit:'250 g pack',price:400,category:'Food',art:'🥜',color:'#f2e1c9'},
 {id:'krama',name:'Handwoven cotton krama',province:'Takeo',seller:'Sreypov’s family',unit:'1 scarf',price:600,category:'Crafts',art:'🧣',color:'#f0d9d7'},
 {id:'basket',name:'Woven palm-leaf basket',province:'Siem Reap',seller:'Rith’s family',unit:'1 basket',price:550,category:'Crafts',art:'🧺',color:'#e9e1cf'},
 {id:'pot',name:'Handmade clay bowl',province:'Kampong Chhnang',seller:'Bopha’s family',unit:'1 bowl',price:325,category:'Home',art:'🥣',color:'#eadad1'},
 {id:'mat',name:'Handwoven reed placemats',province:'Kandal',seller:'Pisey’s family',unit:'Set of 2',price:450,category:'Home',art:'🪴',color:'#dce8d9'},
 {id:'honey',name:'Forest honey',province:'Mondulkiri',seller:'Malis’s family',unit:'250 ml jar',price:650,category:'Food',art:'🍯',color:'#f7dfb4'},
 {id:'coffee',name:'Roasted local coffee',province:'Ratanakiri',seller:'Vuthy’s family',unit:'250 g pack',price:500,category:'Food',art:'☕',color:'#e7d5c6'},
 {id:'noodles',name:'Traditional rice noodles',province:'Kandal',seller:'Srey Neang’s family',unit:'500 g pack',price:200,category:'Food',art:'🍜',color:'#f7eacb'},
 {id:'sesame',name:'Sesame peanut brittle',province:'Kampong Cham',seller:'Nary’s family',unit:'200 g pack',price:175,category:'Food',art:'🍪',color:'#efddc3'},
 {id:'salt',name:'Coastal sea salt',province:'Kep',seller:'Sokun’s family',unit:'500 g bag',price:150,category:'Food',art:'🧂',color:'#e0edf0'},
 {id:'lotus',name:'Roasted lotus seeds',province:'Prey Veng',seller:'Sina’s family',unit:'150 g pack',price:300,category:'Food',art:'🪷',color:'#ebdfe9'},
 {id:'coconut',name:'Coconut cookies',province:'Kampot',seller:'Srey Leak’s family',unit:'200 g box',price:225,category:'Food',art:'🥥',color:'#eee2ca'},
 {id:'silk',name:'Handwoven silk scarf',province:'Takeo',seller:'Chanthy’s family',unit:'1 scarf',price:1800,category:'Crafts',art:'🧵',color:'#e4dbef'},
 {id:'bag',name:'Woven market tote',province:'Siem Reap',seller:'Sophal’s family',unit:'1 bag',price:750,category:'Crafts',art:'👜',color:'#eadcc8'},
 {id:'wood',name:'Hand-carved wooden spoon',province:'Pursat',seller:'Bunthoeun’s family',unit:'Set of 2',price:400,category:'Home',art:'🥄',color:'#e7dbc4'},
 {id:'broom',name:'Natural grass broom',province:'Kampong Chhnang',seller:'Davy’s family',unit:'1 broom',price:250,category:'Home',art:'🧹',color:'#e8e1c3'},
 {id:'soap',name:'Handmade lemongrass soap',province:'Battambang',seller:'Socheata’s family',unit:'100 g bar',price:300,category:'Home',art:'🧼',color:'#dfe9d8'},

];
export const cartTotal = cart => PHSAR_PRODUCTS.reduce((sum,p)=>sum+p.price*(cart[p.id]||0),0);
const money = cents => `$${(cents/100).toFixed(2)}`;
const publicAsset = name => `${process.env.PUBLIC_URL}/IMG/${name}`;
export default function PhsarMarket({lang='en'}){
 const {translateText}=useTranslation();const tr=v=>translateText(lang,v);
 const [category,setCategory]=useState('All');const [search,setSearch]=useState('');const [cart,setCart]=useState({});const [view,setView]=useState('shop');const [bank,setBank]=useState('ABA');const [notice,setNotice]=useState('');
 const count=Object.values(cart).reduce((a,b)=>a+b,0);const total=cartTotal(cart);const selected=PHSAR_PRODUCTS.filter(p=>cart[p.id]);
 const change=(id,delta)=>setCart(c=>({...c,[id]:Math.max(0,Math.min(20,(c[id]||0)+delta))}));
 const products=PHSAR_PRODUCTS.filter(p=>(category==='All'||p.category===category)&&`${p.name} ${p.province} ${tr(p.name)} ${tr(p.province)}`.toLowerCase().includes(search.toLowerCase()));
 return <section className="phsar" aria-label="Phsar community shop">
  {view==='shop'?<><label className="phsar-search"><span>Find something from home</span><input aria-label="Search hometown products" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rice, krama, Kampot…"/></label><button className="phsar-cart-shortcut" aria-label={`View cart, ${count} items`} onClick={()=>setView('cart')}><ShoppingCart size={14}/>Cart ({count})</button><nav className="phsar-categories" aria-label="Product categories">{['All','Food','Crafts','Home'].map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</nav><div className="phsar-products">{products.map(p=><article key={p.id}><div className="phsar-art" style={{background:p.color}} role="img" aria-label={p.name}>{p.art}</div><div className="phsar-product-info"><small><MapPin size={9}/>{p.province}</small><h4>{p.name}</h4><p>{p.seller}</p><span>{p.unit}</span><div><b>{money(p.price)}</b><button aria-label={`Add · ${p.name}`} onClick={()=>{change(p.id,1);setNotice(`${p.name} · added to cart`);}}><Plus size={13}/>Add</button></div></div></article>)}</div>{!products.length&&<p>No matching products. Try another search.</p>}<p className="phsar-notice" role="status">{notice}</p>{count>0&&<button className="phsar-primary" onClick={()=>setView('cart')}>View cart · {count} items · {money(total)}</button>}</>:
  <><button className="phsar-return" onClick={()=>setView(view==='payment'?'cart':'shop')}><ArrowLeft size={13}/>{view==='payment'?'Back to cart':'Continue shopping'}</button><h3>{view==='cart'?'Your basket':'Pay by bank QR'}</h3>{!count?<div className="phsar-empty"><ShoppingCart/><p>Your basket is empty.</p><button className="phsar-primary" onClick={()=>setView('shop')}>Explore hometown products</button></div>:<>{selected.map(p=><div className="phsar-cart-row" key={p.id}><span className="phsar-cart-art">{p.art}</span><div><b>{p.name}</b><small>{money(p.price)} / {p.unit}</small></div>{view==='cart'?<div className="phsar-quantity"><button aria-label={`Remove one · ${p.name}`} onClick={()=>change(p.id,-1)}><Minus size={11}/></button><span>{cart[p.id]}</span><button aria-label={`Add one · ${p.name}`} onClick={()=>change(p.id,1)}><Plus size={11}/></button></div>:<b>×{cart[p.id]}</b>}</div>)}<div className="phsar-total"><span>Total</span><strong>{money(total)}</strong></div><p className="phsar-fine">Collection and delivery arranged with each seller. No delivery fee included.</p>{view==='cart'?<button className="phsar-primary" onClick={()=>setView('payment')}>Continue to payment</button>:<><p className="phsar-label">Choose your bank</p><div className="phsar-banks">{[['ABA','ABALogo.png'],['Wing','WingBankLogo.png']].map(([name,img])=><button key={name} aria-label={`QR payment · ${name}`} aria-pressed={bank===name} onClick={()=>setBank(name)}><img src={publicAsset(img)} alt={`${name} Bank logo`}/><b>{name==='ABA'?'ABA Bank':'Wing Bank'}</b><span>QR payment</span></button>)}</div><div className="phsar-qr-preview"><QrCode size={72}/><b>{bank} QR payment</b><span>Merchant QR not connected</span><small>Preview only · no payment can be made</small></div><p className="phsar-fine">The seller’s verified {bank} merchant QR and payment confirmation must be connected before checkout can accept money.</p></>}</>}</>}
 </section>;
}
