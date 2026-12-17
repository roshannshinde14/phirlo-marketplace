import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { supabase, isConfigured, whatsappNumber } from './supabase';import { Search, Plus, UserRound, LogOut, Menu, X, ShieldCheck, MapPin, Heart, MessageCircle, Camera, Package, Check, XCircle, Clock, Store, ArrowRight, Smartphone, Laptop, Sofa, WashingMachine, Car, Shirt, BookOpen, Grid2X2, Recycle, Leaf, ShoppingCart } from 'lucide-react';import './style.css';

const categories = ['All','Mobiles','Electronics','Furniture','Appliances','Vehicles','Fashion','Books & Sports','Other'];
const conditions = ['Like New','Good','Fair'];
const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n||0));
const wa = (message) => `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

function App(){
  const [session,setSession]=useState(null),[profile,setProfile]=useState(null);
  const [products,setProducts]=useState([]),[mine,setMine]=useState([]),[pending,setPending]=useState([]);
  const [jobs,setJobs]=useState([]),[myJobs,setMyJobs]=useState([]),[allJobs,setAllJobs]=useState([]);
  const [jobForm,setJobForm]=useState({title:'',company:'',location:'',type:'Full-time',salary:'',description:'',contact:''});
  const [view,setView]=useState('home'),[category,setCategory]=useState('All'),[search,setSearch]=useState('');
  const [authOpen,setAuthOpen]=useState(false),[mobileMenu,setMobileMenu]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
  const [authMode,setAuthMode]=useState('login'),[authType,setAuthType]=useState('buyer');
  const [form,setForm]=useState({name:'',email:'',password:'',phone:'',city:''});
  const [otp,setOtp]=useState('');
  const [otpSent,setOtpSent]=useState(false);
  const [listing,setListing]=useState({title:'',description:'',category:'Mobiles',condition:'Good',price:'',city:''});
  const [photos,setPhotos]=useState([]);
  const [adminTab,setAdminTab]=useState('pending');
const [cart,setCart]=useState([]);
const [activeChat,setActiveChat]=useState(null);
const [chatMessages,setChatMessages]=useState([]);
const [chatText,setChatText]=useState('');
const [myChats,setMyChats]=useState([]);
function addToCart(product){
  setCart(prev=>{
    if(prev.some(item=>item.id===product.id)) return prev;
    return [...prev,product];
  });
  setNotice('Product added to cart!');
}

  useEffect(()=>{ if(!isConfigured)return; supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return()=>subscription.unsubscribe();},[]);
  useEffect(()=>{loadProducts();loadJobs();},[]);
  useEffect(()=>{if(session){loadProfile();loadMine();loadMyJobs();}else{setProfile(null);setMine([]);setMyJobs([])}},[session]);
  useEffect(()=>{if(profile?.role==='admin'){loadAdmin();loadAllJobs();}},[profile]);
  async function loadProducts(){if(!supabase)return;const {data,error}=await supabase.from('products').select('*').eq('status','approved').order('created_at',{ascending:false});if(!error)setProducts(data||[]);}
  async function loadJobs(){if(!supabase)return;const {data,error}=await supabase.from('jobs').select('*').eq('status','approved').order('created_at',{ascending:false});if(!error)setJobs(data||[]);}
  async function loadMyJobs(){if(!supabase||!session)return;const {data,error}=await supabase.from('jobs').select('*').eq('poster_id',session.user.id).order('created_at',{ascending:false});if(!error)setMyJobs(data||[]);}
  async function loadAllJobs(){if(!supabase)return;const {data,error}=await supabase.from('jobs').select('*').order('created_at',{ascending:false});if(!error)setAllJobs(data||[]);}
  async function loadProfile(){const {data}=await supabase.from('profiles').select('*').eq('id',session.user.id).single();setProfile(data||null);}
  async function loadMine(){const {data}=await supabase.from('products').select('*').eq('seller_id',session.user.id).order('created_at',{ascending:false});setMine(data||[]);}
  async function loadAdmin(){const {data}=await supabase.from('products').select('*').order('created_at',{ascending:false});setPending(data||[]);}
  
async function openChat(product){
  if(!session){
    setAuthMode('login');
    setAuthType('buyer');
    setAuthOpen(true);
    setNotice('Please login to chat with seller.');
    return;
  }

  if(product.seller_id===session.user.id){
    setNotice("You cannot chat with yourself.");
    return;
  }

  try{
    let {data:conversation,error}=await supabase
      .from('conversations')
      .select('*')
      .eq('product_id',product.id)
      .eq('buyer_id',session.user.id)
      .eq('seller_id',product.seller_id)
      .maybeSingle();

    if(error) throw error;

    if(!conversation){
      const result=await supabase
        .from('conversations')
        .insert({
          product_id:product.id,
          buyer_id:session.user.id,
          seller_id:product.seller_id
        })
        .select()
        .single();

      if(result.error) throw result.error;
      conversation=result.data;
    }

    setActiveChat(conversation);
    setChatText('');
    setView('chat');
    await loadChatMessages(conversation.id);
  }catch(error){
    setNotice(error.message);
  }
}

async function loadChatMessages(conversationId){
  const {data,error}=await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id',conversationId)
    .order('created_at',{ascending:true});

  if(error){
    setNotice(error.message);
    return;
  }

  setChatMessages(data||[]);
}

async function sendChatMessage(){
  const message=chatText.trim();

  if(!message||!activeChat||!session) return;

  const {error}=await supabase
    .from('messages')
    .insert({
      conversation_id:activeChat.id,
      sender_id:session.user.id,
      message
    });

  if(error){
    setNotice(error.message);
    return;
  }

  setChatText('');
  await loadChatMessages(activeChat.id);
}

  async function signOut(){await supabase.auth.signOut();setView('home');setNotice('You are signed out.');}
  
async function submitAuth(e){e.preventDefault();setBusy(true);setNotice('');try{
    if(authMode==='signup' && !otpSent){
      const {data,error}=await supabase.auth.signUp({email:form.email,password:form.password,options:{data:{full_name:form.name,phone:form.phone,city:form.city,account_type:authType}}});
      if(error)throw error;
      if(data.session){setNotice('Account created. You are signed in.');setAuthOpen(false);}else{setOtpSent(true);setNotice('Verification code sent. Check your email.');}
    }else if(authMode==='signup' && otpSent){
      const {data,error}=await supabase.auth.verifyOtp({email:form.email,token:otp.trim(),type:'signup'});
      if(error)throw error;
      setOtp('');setOtpSent(false);setAuthOpen(false);setNotice('Email verified. Welcome to PHIRLO!');
    }else{
      const {error}=await supabase.auth.signInWithPassword({email:form.email,password:form.password});
      if(error)throw error;setAuthOpen(false);setNotice('Welcome back!');
    }
  }catch(err){setNotice(err.message||'Could not complete authentication.')}finally{setBusy(false)}}

  async function resendOtp(){
    setBusy(true);setNotice('');
    try{
      const {error}=await supabase.auth.resend({type:'signup',email:form.email});
      if(error)throw error;
      setNotice('A new verification code has been sent.');
    }catch(err){setNotice(err.message||'Could not resend OTP.')}finally{setBusy(false)}
  }

  async function submitListing(e){e.preventDefault();if(!session){setAuthOpen(true);setNotice('Please sign in as a seller first.');return;}setBusy(true);setNotice('');
    try{
      const urls=[];
      for(const file of photos){const ext=file.name.split('.').pop().toLowerCase();const path=`${session.user.id}/${crypto.randomUUID()}.${ext}`;const {error}=await supabase.storage.from('product-images').upload(path,file,{upsert:false,contentType:file.type});if(error)throw error;const {data}=supabase.storage.from('product-images').getPublicUrl(path);urls.push(data.publicUrl);}
      const {error}=await supabase.from('products').insert({...listing,price:Number(listing.price),seller_id:session.user.id,image_urls:urls,status:'pending'});
      if(error)throw error;setListing({title:'',description:'',category:'Mobiles',condition:'Good',price:'',city:profile?.city||''});setPhotos([]);await loadMine();setView('dashboard');setNotice('Listing submitted! It will appear publicly after admin approval.');
    }catch(err){setNotice(err.message||'Could not submit listing.')}finally{setBusy(false)}
  }

  async function moderate(id,status){setBusy(true);const {error}=await supabase.from('products').update({status}).eq('id',id);if(error)setNotice(error.message);else{setNotice(`Listing ${status}.`);await loadAdmin();await loadProducts();}setBusy(false);}
  async function submitJob(e){e.preventDefault();if(!session){setAuthOpen(true);setNotice('Please sign in before posting a job.');return;}setBusy(true);const {error}=await supabase.from('jobs').insert({...jobForm,poster_id:session.user.id,status:'pending'});if(error)setNotice(error.message);else{setNotice('Job submitted for admin approval.');setJobForm({title:'',company:'',location:'',type:'Full-time',salary:'',description:'',contact:''});await loadMyJobs();nav('dashboard');}setBusy(false);}
  async function moderateJob(id,status){setBusy(true);const {error}=await supabase.from('jobs').update({status}).eq('id',id);if(error)setNotice(error.message);else{setNotice(`Job ${status}.`);await loadAllJobs();await loadJobs();}setBusy(false);}
  const shown=useMemo(()=>products.filter(p=>(category==='All'||p.category===category)&&(`${p.title} ${p.description} ${p.city} ${p.category}`).toLowerCase().includes(search.toLowerCase())),[products,category,search]);
  const isAdmin=profile?.role==='admin';
  function nav(v){setView(v);setMobileMenu(false);window.scrollTo({top:0,behavior:'smooth'});}
  function requireSeller(){if(!session){setAuthType('seller');setAuthOpen(true);return;}if(profile?.role==='buyer'){setNotice('Your account is a buyer account. Create a seller account using a different email to list products.');return;}nav('sell');}
  return <><header className="top"><div className="container nav"><button className="brand" onClick={()=>nav('home')}>phir<span>lo</span><i>.</i></button><nav className={mobileMenu?'links open':'links'}><button onClick={()=>nav('home')}>Home</button><button onClick={()=>nav('browse')}>Shop</button><button onClick={()=>nav('jobs')}>Jobs</button><button onClick={()=>nav('how')}>How it works</button>{session&&<button onClick={()=>nav('dashboard')}>My dashboard</button>}{isAdmin&&<><button onClick={()=>nav('admin')}>Admin</button><button onClick={()=>nav('adminjobs')}>Review jobs</button></>}</nav><div className="nav-actions">{session?<><button className="user-pill" onClick={()=>nav('dashboard')}><UserRound size={16}/>{profile?.full_name?.split(' ')[0]||'Account'}</button><button className="icon-btn" onClick={signOut} aria-label="Sign out"><LogOut size={17}/></button></>:<button className="outline-btn" onClick={()=>{setAuthMode('login');setAuthOpen(true)}}>Login / Sign up</button>}<button className="primary small" onClick={requireSeller}><Plus size={16}/> Sell</button><button className="icon-btn menu-btn" onClick={()=>setMobileMenu(!mobileMenu)}>{mobileMenu?<X/>:<Menu/>}</button></div></div></header>
  {notice&&<div className="notice container"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}
  {!isConfigured&&<div className="setup-warning container"><b>Setup required:</b> Add your Supabase URL and publishable/anon key in the Vercel environment variables. See README.md in the project ZIP.</div>}
  
  {view==='home'&&<><section className="hero"><div className="container hero-grid"><div><span className="eyebrow">THE PRE-LOVED MARKETPLACE</span><h1>Good things deserve<br/>to <em>Phirlo.</em></h1><p>Discover pre-loved finds, sell what you no longer need, and give great products a new beginning.</p><div className="hero-actions"><button className="primary" onClick={()=>nav('browse')}>Explore products <ArrowRight size={17}/></button><button className="outline-btn" onClick={requireSeller}>Start selling</button><button className="text-btn" onClick={()=>nav('jobs')}>Find jobs <ArrowRight size={16}/></button></div><div className="trust"><span><ShieldCheck size={16}/> Admin-reviewed listings</span><span><Store size={16}/> Direct buyer-seller contact</span></div></div><div className="hero-visual"><div className="orb"><Recycle size={58} strokeWidth={1.8}/></div><div className="visual-caption"><small>BUY • SELL • REUSE</small><b>Less waste.<br/>More value.</b></div><div className="floating-card"><Leaf size={24}/> <span>Give it<br/><b>another life</b></span></div></div></div></section>
  <section className="section"><div className="container"><div className="section-title"><div><span className="eyebrow">FIND YOUR NEXT FAVOURITE</span><h2>Explore categories</h2></div><button className="text-btn" onClick={()=>nav('browse')}>View all <ArrowRight size={16}/></button></div><div className="category-grid">{categories.slice(1).map((c,i)=><button className="category-tile" onClick={()=>{setCategory(c);nav('browse')}} key={c}><span className="category-icon">{[<Smartphone size={30}/>,<Laptop size={30}/>,<Sofa size={30}/>,<WashingMachine size={30}/>,<Car size={30}/>,<Shirt size={30}/>,<BookOpen size={30}/>,<Grid2X2 size={30}/>][i]}</span><b>{c}</b></button>)}</div></div></section>
  <section className="section soft"><div className="container"><div className="section-title"><div><span className="eyebrow">FRESH FINDS</span><h2>Recently listed</h2></div><button className="text-btn" onClick={()=>nav('browse')}>Browse all <ArrowRight size={16}/></button></div><ProductGrid products={products.slice(0,4)} onAddToCart={addToCart} onEnquire={p=>window.open(wa(`Hi Phirlo, I am interested in ${p.title} (${money(p.price)}). Please connect me with the seller.`),'_blank')}/></div></section>
  <section className="section"><div className="container sell-banner"><div><span className="eyebrow light">READY FOR A NEW HOME?</span><h2>Turn unused into useful.</h2><p>List your pre-loved products and connect with interested buyers.</p><button className="white-btn" onClick={requireSeller}>List an item <ArrowRight size={16}/></button></div><div className="banner-icon">↗</div></div></section></>}
  {view==='browse'&&<section className="section"><div className="container"><span className="eyebrow">SHOP PRE-LOVED</span><h1 className="page-title">Browse products</h1><div className="search-box"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products, categories or city..."/></div><div className="chips">{categories.map(c=><button key={c} className={category===c?'chip active':'chip'} onClick={()=>setCategory(c)}>{c}</button>)}</div><ProductGrid products={shown} onAddToCart={addToCart} onEnquire={p=>window.open(wa(`Hi Phirlo, I am interested in ${p.title} (${money(p.price)}). Please connect me with the seller.`),'_blank')}/></div></section>}

  {view==='jobs'&&<section className="section"><div className="container"><span className="eyebrow">CAREER OPPORTUNITIES</span><h1 className="page-title">Find your next opportunity</h1><p className="muted">Discover jobs shared by employers and local businesses. Every job post is reviewed before publication.</p><div className="section-title"><h2>Latest jobs</h2><button className="primary" onClick={()=>nav('postjob')}><Plus size={16}/> Post a job</button></div><div className="job-grid">{jobs.map(j=><article className="job-card" key={j.id}><div className="job-top"><span className="job-type">{j.type}</span><span className="status approved">Reviewed</span></div><h3>{j.title}</h3><b>{j.company}</b><p>📍 {j.location}</p>{j.salary&&<p className="job-salary">{j.salary}</p>}<p className="job-desc">{j.description}</p><a className="primary job-apply" href={`https://wa.me/${String(j.contact||'').replace(/\D/g,'')}?text=${encodeURIComponent('Hi, I saw your '+j.title+' job on Phirlo. I am interested. Please share more details.')}`} target="_blank" rel="noreferrer"><MessageCircle size={15}/> Apply / Enquire</a></article>)}</div>{!jobs.length&&<div className="empty-state"><Store size={34}/><h3>No approved jobs yet</h3><p>Be the first employer to post a job on Phirlo.</p></div>}</div></section>}
  {view==='postjob'&&<section className="section"><div className="container narrow"><span className="eyebrow">EMPLOYERS & BUSINESSES</span><h1 className="page-title">Post a job</h1><p className="muted">Submit a genuine vacancy. It will be reviewed before appearing publicly. Never ask applicants for fees, deposits or OTPs.</p>{!session?<button className="primary" onClick={()=>setAuthOpen(true)}>Login / Sign up to post</button>:<form className="panel form-grid" onSubmit={submitJob}><label>Job title<input required value={jobForm.title} onChange={e=>setJobForm({...jobForm,title:e.target.value})} placeholder="e.g. Sales Executive"/></label><label>Company / Employer name<input required value={jobForm.company} onChange={e=>setJobForm({...jobForm,company:e.target.value})} placeholder="Business name"/></label><label>Job location<input required value={jobForm.location} onChange={e=>setJobForm({...jobForm,location:e.target.value})} placeholder="City / Area"/></label><label>Job type<select value={jobForm.type} onChange={e=>setJobForm({...jobForm,type:e.target.value})}><option>Full-time</option><option>Part-time</option><option>Work from home</option><option>Contract</option><option>Internship</option></select></label><label>Salary / pay range<input value={jobForm.salary} onChange={e=>setJobForm({...jobForm,salary:e.target.value})} placeholder="e.g. ₹15,000–₹20,000 per month"/></label><label>Employer WhatsApp number<input required type="tel" pattern="[0-9+ ]{10,16}" value={jobForm.contact} onChange={e=>setJobForm({...jobForm,contact:e.target.value})} placeholder="Include country code, e.g. 919876543210"/></label><label className="full">Job description and requirements<textarea required maxLength="3000" value={jobForm.description} onChange={e=>setJobForm({...jobForm,description:e.target.value})} placeholder="Responsibilities, skills, education, experience, working hours..."/></label><button className="primary full" disabled={busy}>{busy?'Submitting...':'Submit job for approval'}</button></form>}</div></section>}
  {view==='sell'&&<section className="section"><div className="container narrow"><span className="eyebrow">SELL ON PHIRLO</span><h1 className="page-title">List your product</h1><p className="muted">Your listing will be reviewed by the Phirlo admin before it appears publicly.</p>{!session?<button className="primary" onClick={()=>setAuthOpen(true)}>Sign in to continue</button>:<form className="panel form-grid" onSubmit={submitListing}><label>Product title<input required minLength="3" maxLength="100" value={listing.title} onChange={e=>setListing({...listing,title:e.target.value})} placeholder="e.g. Samsung Galaxy S22"/></label><label>Category<select value={listing.category} onChange={e=>setListing({...listing,category:e.target.value})}>{categories.slice(1).map(c=><option key={c}>{c}</option>)}</select></label><label>Expected price (₹)<input required type="number" min="1" value={listing.price} onChange={e=>setListing({...listing,price:e.target.value})} placeholder="Enter price"/></label><label>Condition<select value={listing.condition} onChange={e=>setListing({...listing,condition:e.target.value})}>{conditions.map(c=><option key={c}>{c}</option>)}</select></label><label>City<input required value={listing.city} onChange={e=>setListing({...listing,city:e.target.value})} placeholder="Your city"/></label><label className="full">Description<textarea value={listing.description} onChange={e=>setListing({...listing,description:e.target.value})} maxLength="2000" placeholder="Mention age, condition, accessories, defects, etc."/></label><label className="full upload-label"><Camera/> Product photos (up to 5)<input type="file" accept="image/*" multiple onChange={e=>setPhotos(Array.from(e.target.files||[]).slice(0,5))}/><small>{photos.length} photo(s) selected. Use clear photos you own or have permission to upload.</small></label><button className="primary full" disabled={busy}>{busy?'Submitting...':'Submit for admin approval'}</button></form>}</div></section>}
  {view==='dashboard'&&<section className="section"><div className="container"><span className="eyebrow">YOUR PHIRLO ACCOUNT</span><h1 className="page-title">My dashboard</h1>{!session?<button className="primary" onClick={()=>setAuthOpen(true)}>Login to view dashboard</button>:<><div className="dashboard-head"><div><h3>{profile?.full_name||'Welcome'}</h3><p className="muted">{profile?.email||session.user.email} · {profile?.role||'buyer'}</p></div><button className="primary" onClick={requireSeller}><Plus size={16}/> Add listing</button></div><div className="stats"><div><b>{mine.length}</b><span>Your listings</span></div><div><b>{mine.filter(p=>p.status==='approved').length}</b><span>Approved</span></div><div><b>{mine.filter(p=>p.status==='pending').length}</b><span>Pending review</span></div></div><div className="table-wrap"><table><thead><tr><th>Product</th><th>Price</th><th>Status</th><th>Added</th></tr></thead><tbody>{mine.map(p=><tr key={p.id}><td>{p.title}</td><td>{money(p.price)}</td><td><span className={`status ${p.status}`}>{p.status}</span>{p.rejection_reason&&<small>{p.rejection_reason}</small>}</td><td>{new Date(p.created_at).toLocaleDateString('en-IN')}</td></tr>)}</tbody></table>{!mine.length&&<p className="empty">You haven't listed anything yet.</p>}</div></>}</div></section>}
  {view==='admin'&&<section className="section"><div className="container"><span className="eyebrow">CONTROL CENTRE</span><h1 className="page-title">Admin dashboard</h1>{!isAdmin?<div className="panel"><ShieldCheck/><h3>Admin access only</h3><p className="muted">Sign in with the account promoted to admin in Supabase.</p></div>:<><div className="chips">{['pending','approved','rejected','sold'].map(s=><button className={adminTab===s?'chip active':'chip'} onClick={()=>setAdminTab(s)} key={s}>{s}</button>)}</div><div className="admin-list">{pending.filter(p=>p.status===adminTab).map(p=><article className="admin-card" key={p.id}><div className="admin-photo">{p.image_urls?.[0]?<img src={p.image_urls[0]} alt={p.title}/>:<Package/>}</div><div className="admin-info"><span className="status">{p.status}</span><h3>{p.title}</h3><b>{money(p.price)}</b><p>{p.category} · {p.condition} · {p.city}</p><p className="muted">{p.description}</p><small>Seller ID: {p.seller_id}</small><div className="admin-actions">{p.status!=='approved'&&<button className="approve" disabled={busy} onClick={()=>moderate(p.id,'approved')}><Check size={15}/> Approve</button>}{p.status!=='rejected'&&<button className="reject" disabled={busy} onClick={()=>moderate(p.id,'rejected')}><XCircle size={15}/> Reject</button>}{p.status==='approved'&&<button className="outline-btn" onClick={()=>moderate(p.id,'sold')}>Mark sold</button>}</div></div></article>)}{!pending.some(p=>p.status===adminTab)&&<p className="empty">No {adminTab} listings.</p>}</div></>}</div></section>}
  {view==='how'&&<section className="section"><div className="container narrow"><span className="eyebrow">SIMPLE & TRANSPARENT</span><h1 className="page-title">How Phirlo works</h1><div className="how-list"><p><b>1. Create an account.</b> Register as a buyer or seller using your email.</p><p><b>2. List your product.</b> Sellers upload details and photos. Listings remain pending until reviewed.</p><p><b>3. Browse and enquire.</b> Buyers browse approved listings and send an enquiry via WhatsApp.</p><p><b>4. Complete the deal safely.</b> Buyer and seller arrange inspection, delivery and payment directly.</p></div><div className="safety panel"><ShieldCheck/><b>Safety first</b><p>Meet in a safe public place where possible, inspect items before paying, verify ownership, and never share OTPs or banking passwords. Phirlo does not hold buyer funds or guarantee the condition of listed goods.</p></div></div></section>}

  {view==='adminjobs'&&<section className="section"><div className="container"><span className="eyebrow">EMPLOYMENT MODERATION</span><h1 className="page-title">Job approval dashboard</h1>{!isAdmin?<div className="panel">Admin access only.</div>:<div className="admin-list">{allJobs.map(j=><article className="admin-card" key={j.id}><div className="admin-photo"><Store/></div><div className="admin-info"><span className={`status ${j.status}`}>{j.status}</span><h3>{j.title}</h3><b>{j.company}</b><p>{j.location} · {j.type} · {j.salary}</p><p className="muted">{j.description}</p><small>Employer contact: {j.contact}</small><div className="admin-actions">{j.status!=='approved'&&<button className="approve" disabled={busy} onClick={()=>moderateJob(j.id,'approved')}><Check size={15}/> Approve</button>}{j.status!=='rejected'&&<button className="reject" disabled={busy} onClick={()=>moderateJob(j.id,'rejected')}><XCircle size={15}/> Reject</button>}</div></div></article>)}{!allJobs.length&&<p className="empty">No job posts yet.</p>}</div>}</div></section>}
  <footer><div className="container footer-grid"><div><button className="brand footer-brand" onClick={()=>nav('home')}>phir<span>lo</span><i>.</i></button><p>Give good things another go.</p></div><div><b>Explore</b><button onClick={()=>nav('browse')}>Browse products</button><button onClick={requireSeller}>Sell on Phirlo</button><button onClick={()=>nav('how')}>How it works</button></div><div><b>Contact</b><a href={wa('Hi Phirlo, I have a question.')} target="_blank" rel="noreferrer">WhatsApp +91 77570 35206</a><small>India · Pre-loved marketplace</small></div></div><div className="container copyright">© {new Date().getFullYear()} Phirlo. Listings are subject to review. Brand/trademark availability has not been verified.</div></footer>
 
  {authOpen&&<div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><div className="modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setAuthOpen(false)}><X/></button><span className="eyebrow">WELCOME TO PHIRLO</span><h2>{otpSent?'Verify your email':authMode==='login'?'Welcome back':'Create your account'}</h2>{!otpSent&&<><div className="auth-switch"><button className={authMode==='login'?'selected':''} onClick={()=>{setAuthMode('login');setOtpSent(false);setOtp('');}}>Login</button><button className={authMode==='signup'?'selected':''} onClick={()=>{setAuthMode('signup');setOtpSent(false);setOtp('');}}>Sign up</button></div>{authMode==='signup'&&<div className="chips"><button className={authType==='buyer'?'chip active':'chip'} onClick={()=>setAuthType('buyer')}>Buyer</button><button className={authType==='seller'?'chip active':'chip'} onClick={()=>setAuthType('seller')}>Seller</button></div>}</>}

  <form className="form-grid" onSubmit={submitAuth}>
    {otpSent?<><p className="muted full">Enter the 6-digit verification code sent to {form.email}.</p><label className="full">Email verification code<input required type="text" inputMode="numeric" maxLength="6" pattern="[0-9]{6}" placeholder="Enter 6-digit OTP" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))}/></label><button className="primary full" disabled={busy||otp.length!==6}>{busy?'Please wait...':'Verify OTP'}</button><button type="button" className="full" disabled={busy} onClick={resendOtp}>Resend OTP</button></>:<>{authMode==='signup'&&<><label className="full">Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label className="full">Phone<input required value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label className="full">City<input required value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label></>}<label className="full">Email<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label className="full">Password<input required type="password" minLength="6" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label><button className="primary full" disabled={busy}>{busy?'Please wait...':authMode==='login'?'Login':'Create account'}</button></>}
  </form>
  <p className="muted tiny">By continuing, you agree to use Phirlo responsibly. Email confirmation may be required.</p></div></div>}
  </>;
}


function ProductGrid({products,onEnquire,onAddToCart,onOpenChat}){
  if(!products.length) return (
    <div className="empty-state">
      <Package size={35}/>
      <h3>No approved listings yet</h3>
      <p>New seller listings will appear here after admin review.</p>
    </div>
  );

  return (
    <div className="product-grid">
      {products.map(p=>(
        <article className="product-card" key={p.id}>
          <div className="product-image">
            {p.image_urls?.[0]
              ? <img src={p.image_urls[0]} alt={p.title}/>
              : <Package size={42}/>
            }
            <span>{p.condition}</span>
          </div>

          <div className="product-body">
            <small>{p.category} · {p.city}</small>
            <h3>{p.title}</h3>
            <b>{money(p.price)}</b>

            <button onClick={()=>onOpenChat(p)}>
              <MessageCircle size={15}/> Chat with Seller
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}


createRoot(document.getElementById('root')).render(<App/>);
