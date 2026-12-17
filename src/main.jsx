import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { supabase, isConfigured, whatsappNumber } from './supabase';import { Search, Plus, UserRound, LogOut, Menu, X, ShieldCheck, MapPin, Heart, MessageCircle, Camera, Package, Check, XCircle, Clock, Store, ArrowRight, Smartphone, Laptop, Sofa, WashingMachine, Car, Shirt, BookOpen, Grid2X2, Recycle, Leaf, ShoppingCart, Bell, House, ClipboardList, CircleUserRound, Bike, PawPrint, BriefcaseBusiness } from 'lucide-react';import './style.css';

const categories = ['All','Mobiles','Electronics','Furniture','Appliances','Vehicles','Fashion','Books & Sports','Other'];
const conditions = ['Like New','Good','Fair'];
const categoryVisuals = {
  Mobiles: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=500&q=85',
  Electronics: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=85',
  Furniture: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=500&q=85',
  Appliances: 'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=500&q=85',
  Vehicles: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=500&q=85',
  Fashion: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=500&q=85',
  'Books & Sports': 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=500&q=85',
  Other: 'https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=500&q=85'
};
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
const [notifications,setNotifications]=useState([]),[notificationOpen,setNotificationOpen]=useState(false);
const [cart,setCart]=useState([]);
const [profileEditing,setProfileEditing]=useState(false);
const [profileForm,setProfileForm]=useState({full_name:'',phone:'',city:''});
const [newPassword,setNewPassword]=useState('');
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
  async function loadAdmin(){
    if(!supabase) return;
    const {data,error}=await supabase.from('products').select('*').order('created_at',{ascending:false});
    if(error){setNotice('Admin listings could not load: '+error.message);return;}
    setPending(data||[]);
  }
  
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

async function loadMyChats(){
  if(!session) return;
  const {data,error}=await supabase
    .from('conversations')
    .select('*, products(title,price,image_urls)')
    .or(`buyer_id.eq.${session.user.id},seller_id.eq.${session.user.id}`)
    .order('created_at',{ascending:false});
  if(error){setNotice(error.message);return;}
  setMyChats(data||[]);
}

async function openExistingChat(conversation){
  setActiveChat(conversation);
  setChatText('');
  setChatMessages([]);
  setView('chat');
  await loadChatMessages(conversation.id);
}

useEffect(()=>{
  if(!activeChat?.id || !session) return;
  const channel=supabase
    .channel(`phirlo-chat-${activeChat.id}`)
    .on('postgres_changes',{
      event:'INSERT',schema:'public',table:'messages',
      filter:`conversation_id=eq.${activeChat.id}`
    },payload=>{
      setChatMessages(previous=>previous.some(item=>item.id===payload.new.id)
        ? previous : [...previous,payload.new]);
    })
    .subscribe();
  return ()=>{supabase.removeChannel(channel);};
},[activeChat?.id,session?.user?.id]);

  async function loadNotifications(){
    if(!supabase || !session?.user?.id) return;
    const {data,error}=await supabase.from('notifications').select('*').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(30);
    if(error){setNotice('Notifications could not load: '+error.message);return;}
    setNotifications(data||[]);
  }
  async function openNotification(item){
    if(!item) return;
    if(!item.is_read){
      const {error}=await supabase.from('notifications').update({is_read:true}).eq('id',item.id).eq('user_id',session.user.id);
      if(!error) setNotifications(prev=>prev.map(n=>n.id===item.id?{...n,is_read:true}:n));
    }
    setNotificationOpen(false);
    if(item.type==='product_status'){nav('dashboard');return;}
    if(item.related_id){
      const {data}=await supabase.from('conversations').select('*, products(title,price,image_urls)').eq('id',item.related_id).maybeSingle();
      if(data){await openExistingChat(data);return;}
    }
    nav('mychats');
  }
  useEffect(()=>{
    if(!session?.user?.id || !supabase){setNotifications([]);return;}
    loadNotifications();
    const channel=supabase.channel(`phirlo-notifications-${session.user.id}`)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:`user_id=eq.${session.user.id}`},payload=>{
        setNotifications(prev=>[payload.new,...prev.filter(n=>n.id!==payload.new.id)].slice(0,30));
      })
      .subscribe();
    return ()=>{supabase.removeChannel(channel);};
  },[session?.user?.id]);
  async function signOut(){await supabase.auth.signOut();setView('home');setNotice('You are signed out.');}
  async function saveProfile(e){e.preventDefault();if(!session)return;setBusy(true);const updates={full_name:profileForm.full_name.trim(),phone:profileForm.phone.trim(),city:profileForm.city.trim()};const {error}=await supabase.from('profiles').update(updates).eq('id',session.user.id);if(error){setNotice('Profile update failed: '+error.message);}else{setProfile(prev=>({...prev,...updates}));setProfileEditing(false);setNotice('Profile updated successfully.');}setBusy(false);}
  async function changePassword(e){e.preventDefault();if(newPassword.length<6){setNotice('Password must be at least 6 characters.');return;}setBusy(true);const {error}=await supabase.auth.updateUser({password:newPassword});if(error)setNotice(error.message);else{setNotice('Password updated successfully.');setNewPassword('');}setBusy(false);}
  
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
  return <><header className="top"><div className="container nav"><button className="brand" onClick={()=>nav('home')}>phir<span>lo</span><i>.</i></button><nav className={mobileMenu?'links open':'links'}><button onClick={()=>nav('home')}>Home</button><button onClick={()=>nav('browse')}>Shop</button><button onClick={()=>nav('jobs')}>Jobs</button><button onClick={()=>nav('how')}>How it works</button>{session&&<button onClick={()=>nav('dashboard')}>My dashboard</button>}{isAdmin&&<><button onClick={()=>nav('admin')}>Admin</button><button onClick={()=>nav('adminjobs')}>Review jobs</button></>}</nav><div className="nav-actions">{session&&<div className="notification-wrap"><button className="icon-btn notification-trigger" onClick={()=>setNotificationOpen(v=>!v)} aria-label="Notifications"><Bell size={19}/>{notifications.filter(n=>!n.is_read).length>0&&<span className="notification-count">{notifications.filter(n=>!n.is_read).length>99?'99+':notifications.filter(n=>!n.is_read).length}</span>}</button>{notificationOpen&&<div className="notification-popover"><div className="notification-heading"><b>Notifications</b><button onClick={loadNotifications}>Refresh</button></div>{notifications.length?notifications.map(n=><button key={n.id} className={`notification-item ${n.is_read?'read':''}`} onClick={()=>openNotification(n)}><span className="notification-dot"></span><span><b>{n.title}</b><small>{n.body}</small><time>{new Date(n.created_at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</time></span></button>):<div className="notification-empty"><Bell size={22}/><b>You're all caught up</b><small>Your product and chat updates will appear here.</small></div>}</div>}</div>}{session?<><button className="user-pill" onClick={()=>nav('account')}><UserRound size={16}/>{profile?.full_name?.split(' ')[0]||'Account'}</button><button className="icon-btn" onClick={signOut} aria-label="Sign out"><LogOut size={17}/></button></>:<button className="outline-btn" onClick={()=>{setAuthMode('login');setAuthOpen(true)}}>Login / Sign up</button>}<button className="primary small" onClick={requireSeller}><Plus size={16}/> Sell</button><button className="icon-btn menu-btn" onClick={()=>setMobileMenu(!mobileMenu)}>{mobileMenu?<X/>:<Menu/>}</button></div></div></header>
  {notice&&<div className="notice container"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}
  {!isConfigured&&<div className="setup-warning container"><b>Setup required:</b> Add your Supabase URL and publishable/anon key in the Vercel environment variables. See README.md in the project ZIP.</div>}
  
  
{view==='home'&&<><section className="hero"><div className="container hero-grid"><div><span className="eyebrow">THE PRE-LOVED MARKETPLACE</span><h1>Good things deserve<br/>to <em>Phirlo.</em></h1><p>Discover pre-loved finds, sell what you no longer need, and give great products a new beginning.</p><div className="hero-actions"><button className="primary" onClick={()=>nav('browse')}>Explore products <ArrowRight size={17}/></button><button className="outline-btn" onClick={requireSeller}>Start selling</button><button className="text-btn" onClick={()=>nav('jobs')}>Find jobs <ArrowRight size={16}/></button></div><div className="trust"><span><ShieldCheck size={16}/> Admin-reviewed listings</span><span><Store size={16}/> Direct buyer-seller contact</span></div></div><div className="hero-visual"><img className="hero-photo" src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1100&q=90" alt="Carefully selected pre-loved products" /><div className="hero-photo-shade"></div><div className="visual-caption"><small>BUY • SELL • REUSE</small><b>Less waste.<br/>More value.</b></div><div className="floating-card"><Recycle size={23}/> <span>Give it<br/><b>another life</b></span></div></div></div></section>
<section className="section"><div className="container"><div className="section-title"><div><span className="eyebrow">FIND YOUR NEXT FAVOURITE</span><h2>Explore categories</h2></div><button className="text-btn" onClick={()=>nav('browse')}>View all <ArrowRight size={16}/></button></div><div className="category-grid">{categories.slice(1).map(c=><button className="category-tile" onClick={()=>{setCategory(c);nav('browse')}} key={c}><span className="category-photo"><img src={categoryVisuals[c]} alt={`${c} category`} loading="lazy"/></span><b>{c}</b></button>)}</div></div></section>
<section className="section soft"><div className="container"><div className="section-title"><div><span className="eyebrow">FRESH FINDS</span><h2>Recently listed</h2></div><button className="text-btn" onClick={()=>nav('browse')}>Browse all <ArrowRight size={16}/></button></div><ProductGrid products={products.slice(0,4)} onOpenChat={openChat}/></div></section>
<section className="section"><div className="container sell-banner"><div><span className="eyebrow light">READY FOR A NEW HOME?</span><h2>Turn unused into useful.</h2><p>List your pre-loved products and connect with interested buyers.</p><button className="white-btn" onClick={requireSeller}>List an item <ArrowRight size={16}/></button></div><div className="banner-icon">↗</div></div></section></>}
{view==='browse'&&<section className="section"><div className="container"><span className="eyebrow">SHOP PRE-LOVED</span><h1 className="page-title">Browse products</h1><div className="search-box"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products, categories or city..."/></div><div className="chips">{categories.map(c=><button key={c} className={category===c?'chip active':'chip'} onClick={()=>setCategory(c)}>{c}</button>)}</div><ProductGrid products={shown} onOpenChat={openChat}/></div></section>}

  {view==='jobs'&&<section className="section"><div className="container"><span className="eyebrow">CAREER OPPORTUNITIES</span><h1 className="page-title">Find your next opportunity</h1><p className="muted">Discover jobs shared by employers and local businesses. Every job post is reviewed before publication.</p><div className="section-title"><h2>Latest jobs</h2><button className="primary" onClick={()=>nav('postjob')}><Plus size={16}/> Post a job</button></div><div className="job-grid">{jobs.map(j=><article className="job-card" key={j.id}><div className="job-top"><span className="job-type">{j.type}</span><span className="status approved">Reviewed</span></div><h3>{j.title}</h3><b>{j.company}</b><p>📍 {j.location}</p>{j.salary&&<p className="job-salary">{j.salary}</p>}<p className="job-desc">{j.description}</p><a className="primary job-apply" href={`https://wa.me/${String(j.contact||'').replace(/\D/g,'')}?text=${encodeURIComponent('Hi, I saw your '+j.title+' job on Phirlo. I am interested. Please share more details.')}`} target="_blank" rel="noreferrer"><MessageCircle size={15}/> Apply / Enquire</a></article>)}</div>{!jobs.length&&<div className="empty-state"><Store size={34}/><h3>No approved jobs yet</h3><p>Be the first employer to post a job on Phirlo.</p></div>}</div></section>}
  {view==='postjob'&&<section className="section"><div className="container narrow"><span className="eyebrow">EMPLOYERS & BUSINESSES</span><h1 className="page-title">Post a job</h1><p className="muted">Submit a genuine vacancy. It will be reviewed before appearing publicly. Never ask applicants for fees, deposits or OTPs.</p>{!session?<button className="primary" onClick={()=>setAuthOpen(true)}>Login / Sign up to post</button>:<form className="panel form-grid" onSubmit={submitJob}><label>Job title<input required value={jobForm.title} onChange={e=>setJobForm({...jobForm,title:e.target.value})} placeholder="e.g. Sales Executive"/></label><label>Company / Employer name<input required value={jobForm.company} onChange={e=>setJobForm({...jobForm,company:e.target.value})} placeholder="Business name"/></label><label>Job location<input required value={jobForm.location} onChange={e=>setJobForm({...jobForm,location:e.target.value})} placeholder="City / Area"/></label><label>Job type<select value={jobForm.type} onChange={e=>setJobForm({...jobForm,type:e.target.value})}><option>Full-time</option><option>Part-time</option><option>Work from home</option><option>Contract</option><option>Internship</option></select></label><label>Salary / pay range<input value={jobForm.salary} onChange={e=>setJobForm({...jobForm,salary:e.target.value})} placeholder="e.g. ₹15,000–₹20,000 per month"/></label><label>Employer WhatsApp number<input required type="tel" pattern="[0-9+ ]{10,16}" value={jobForm.contact} onChange={e=>setJobForm({...jobForm,contact:e.target.value})} placeholder="Include country code, e.g. 919876543210"/></label><label className="full">Job description and requirements<textarea required maxLength="3000" value={jobForm.description} onChange={e=>setJobForm({...jobForm,description:e.target.value})} placeholder="Responsibilities, skills, education, experience, working hours..."/></label><button className="primary full" disabled={busy}>{busy?'Submitting...':'Submit job for approval'}</button></form>}</div></section>}
  {view==='sell'&&<section className="section"><div className="container narrow"><span className="eyebrow">SELL ON PHIRLO</span><h1 className="page-title">List your product</h1><p className="muted">Your listing will be reviewed by the Phirlo admin before it appears publicly.</p>{!session?<button className="primary" onClick={()=>setAuthOpen(true)}>Sign in to continue</button>:<form className="panel form-grid" onSubmit={submitListing}><label>Product title<input required minLength="3" maxLength="100" value={listing.title} onChange={e=>setListing({...listing,title:e.target.value})} placeholder="e.g. Samsung Galaxy S22"/></label><label>Category<select value={listing.category} onChange={e=>setListing({...listing,category:e.target.value})}>{categories.slice(1).map(c=><option key={c}>{c}</option>)}</select></label><label>Expected price (₹)<input required type="number" min="1" value={listing.price} onChange={e=>setListing({...listing,price:e.target.value})} placeholder="Enter price"/></label><label>Condition<select value={listing.condition} onChange={e=>setListing({...listing,condition:e.target.value})}>{conditions.map(c=><option key={c}>{c}</option>)}</select></label><label>City<input required value={listing.city} onChange={e=>setListing({...listing,city:e.target.value})} placeholder="Your city"/></label><label className="full">Description<textarea value={listing.description} onChange={e=>setListing({...listing,description:e.target.value})} maxLength="2000" placeholder="Mention age, condition, accessories, defects, etc."/></label><label className="full upload-label"><Camera/> Product photos (up to 5)<input type="file" accept="image/*" multiple onChange={e=>setPhotos(Array.from(e.target.files||[]).slice(0,5))}/><small>{photos.length} photo(s) selected. Use clear photos you own or have permission to upload.</small></label><button className="primary full" disabled={busy}>{busy?'Submitting...':'Submit for admin approval'}</button></form>}</div></section>}
  

{view==='account'&&<section className="section"><div className="container" style={{maxWidth:760}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',marginBottom:22}}><h1 className="page-title" style={{margin:0}}>My Account</h1><button className="text-btn" onClick={()=>{if(!session){setAuthOpen(true);return;}setProfileForm({full_name:profile?.full_name||session.user.user_metadata?.full_name||'',phone:profile?.phone||session.user.user_metadata?.phone||'',city:profile?.city||session.user.user_metadata?.city||''});setProfileEditing(true);}}>View &amp; Edit Profile</button></div>{!session?<div className="panel"><h3>Welcome to PHIRLO</h3><p className="muted">Login to view your account and manage your profile.</p><button className="primary" onClick={()=>setAuthOpen(true)}>Login / Sign up</button></div>:<><div className="panel" style={{display:'flex',alignItems:'center',gap:18,border:'1px solid #e3c84b',borderRadius:18,padding:22,marginBottom:18}}><div style={{width:68,height:68,borderRadius:'50%',background:'#e8f2ff',display:'grid',placeItems:'center',color:'#0756a5'}}><UserRound size={36}/></div><div><h2 style={{margin:'0 0 5px'}}>{profile?.full_name||session.user.user_metadata?.full_name||'PHIRLO User'}</h2><p className="muted" style={{margin:0}}>{profile?.role==='admin'?'Administrator':(session.user.user_metadata?.account_type||profile?.role||'Buyer')}</p></div></div>{profileEditing&&<form className="panel form-grid" onSubmit={saveProfile} style={{marginBottom:18}}><h3 className="full">Edit profile</h3><label className="full">Full name<input required value={profileForm.full_name} onChange={e=>setProfileForm({...profileForm,full_name:e.target.value})}/></label><label className="full">Email<input value={session.user.email||''} disabled/></label><label className="full">Phone<input value={profileForm.phone} onChange={e=>setProfileForm({...profileForm,phone:e.target.value})}/></label><label className="full">City<input value={profileForm.city} onChange={e=>setProfileForm({...profileForm,city:e.target.value})}/></label><div className="full" style={{display:'flex',gap:10}}><button className="primary" disabled={busy}>{busy?'Saving...':'Save changes'}</button><button type="button" className="outline-btn" onClick={()=>setProfileEditing(false)}>Cancel</button></div></form>}<div className="panel" style={{padding:0,overflow:'hidden'}}>{[[Package,'My Ads','Manage your product listings','dashboard'],[MessageCircle,'My Chats','Messages with buyers and sellers','mychats'],[BriefcaseBusiness,'My Jobs','View jobs you have posted','dashboard'],[Heart,'Wishlist','Your saved items','wishlist'],[ShieldCheck,'Verification','Account verification options','verification'],[Grid2X2,'Settings','Privacy, notifications and logout','settings'],[MessageCircle,'Help & Support','Contact the PHIRLO team','support']].map(([Icon,title,sub,target],i)=><button key={title} onClick={()=>{if(target==='mychats'){loadMyChats().then(()=>nav('mychats'));}else if(target==='support'){window.open(wa('Hi PHIRLO, I need help with my account.'),'_blank');}else if(target==='wishlist'||target==='verification'){setNotice(target==='wishlist'?'Wishlist feature is coming soon.':'Verification feature is coming soon.');}else nav(target);}} style={{width:'100%',display:'flex',alignItems:'center',gap:16,textAlign:'left',padding:'18px 16px',border:0,borderBottom:i===6?'0':'1px solid #e5e7eb',background:i===2?'#edf5ff':'white',cursor:'pointer',color:'inherit'}}><Icon size={25}/><span style={{flex:1}}><b style={{display:'block',fontSize:17,fontWeight:600}}>{title}</b><small className="muted">{sub}</small></span><span style={{fontSize:24}}>›</span></button>)}</div></>}</div></section>}
  {view==='settings'&&<section className="section"><div className="container" style={{maxWidth:760}}><button className="text-btn" onClick={()=>nav('account')}>← Back to My Account</button><h1 className="page-title" style={{marginTop:18}}>Settings</h1><div className="panel" style={{padding:0,overflow:'hidden'}}><div style={{padding:18,borderBottom:'1px solid #e5e7eb'}}><b>Privacy</b><p className="muted" style={{margin:'4px 0 12px'}}>Change your account password</p><form onSubmit={changePassword} style={{display:'flex',gap:8,flexWrap:'wrap'}}><input type="password" minLength="6" placeholder="New password (min. 6 characters)" value={newPassword} onChange={e=>setNewPassword(e.target.value)} style={{flex:'1 1 220px'}}/><button className="primary" disabled={busy||!newPassword}>Update password</button></form></div><button onClick={()=>{setNotificationOpen(true);setNotice('Use the bell icon in the top bar to view and manage your notifications.');}} style={{width:'100%',padding:18,textAlign:'left',border:0,borderBottom:'1px solid #e5e7eb',background:'white',color:'inherit'}}><b>Notifications</b><p className="muted" style={{margin:'4px 0 0'}}>Product updates and chat messages</p></button><div style={{padding:18,borderBottom:'1px solid #e5e7eb'}}><b>Theme</b><p className="muted" style={{margin:'4px 0 0'}}>Light theme</p></div><button onClick={signOut} style={{width:'100%',padding:18,textAlign:'left',border:0,borderBottom:'1px solid #e5e7eb',background:'white',color:'#b42318',fontWeight:600}}>Logout</button><button onClick={async()=>{await supabase.auth.signOut({scope:'global'});setView('home');setNotice('You have been logged out from all devices.');}} style={{width:'100%',padding:18,textAlign:'left',border:0,background:'white',color:'inherit',fontWeight:600}}>Logout from all devices</button></div><p className="muted" style={{fontSize:12,marginTop:14}}>Account deletion is not enabled yet. Contact PHIRLO support if you need your account removed.</p></div></section>}
  {view==='dashboard'&&<section className="section"><div className="container"><span className="eyebrow">YOUR PHIRLO ACCOUNT</span><h1 className="page-title">My dashboard</h1>{!session?<button className="primary" onClick={()=>setAuthOpen(true)}>Login to view dashboard</button>:<><div className="dashboard-head"><div><h3>{profile?.full_name||'Welcome'}</h3><p className="muted">{profile?.email||session.user.email} · {profile?.role||'buyer'}</p></div><div><button className="primary" onClick={async()=>{await loadMyChats();setView('mychats');}}><MessageCircle size={16}/> My Chats</button> <button className="primary" onClick={requireSeller}><Plus size={16}/> Add listing</button></div></div><div className="stats"><div><b>{mine.length}</b><span>Your listings</span></div><div><b>{mine.filter(p=>p.status==='approved').length}</b><span>Approved</span></div><div><b>{mine.filter(p=>p.status==='pending').length}</b><span>Pending review</span></div></div><div className="table-wrap"><table><thead><tr><th>Product</th><th>Price</th><th>Status</th><th>Added</th></tr></thead><tbody>{mine.map(p=><tr key={p.id}><td>{p.title}</td><td>{money(p.price)}</td><td><span className={`status ${p.status}`}>{p.status}</span>{p.rejection_reason&&<small>{p.rejection_reason}</small>}</td><td>{new Date(p.created_at).toLocaleDateString('en-IN')}</td></tr>)}</tbody></table>{!mine.length&&<p className="empty">You haven't listed anything yet.</p>}</div></>}</div></section>}


  {view==='admin'&&<section className="section"><div className="container"><span className="eyebrow">PHIRLO MODERATION</span><h1 className="page-title">Product approval dashboard</h1>{!isAdmin?<div className="panel">Admin access only.</div>:<><div className="section-title"><div><h2>Manage listings</h2><p className="muted">Review seller submissions before they appear publicly.</p></div><button className="outline-btn" onClick={loadAdmin} disabled={busy}>Refresh listings</button></div><div className="chips">{['pending','approved','rejected','all'].map(tab=><button key={tab} className={adminTab===tab?'chip active':'chip'} onClick={()=>setAdminTab(tab)}>{tab==='all'?'All listings':tab[0].toUpperCase()+tab.slice(1)} ({tab==='all'?pending.length:pending.filter(p=>p.status===tab).length})</button>)}</div><div className="admin-list">{pending.filter(p=>adminTab==='all'||p.status===adminTab).map(p=><article className="admin-card" key={p.id}><div className="admin-photo">{p.image_urls?.[0]?<img src={p.image_urls[0]} alt={p.title} style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:12}}/>:<Package/>}</div><div className="admin-info"><span className={`status ${p.status}`}>{p.status||'pending'}</span><h3>{p.title}</h3><b>{money(p.price)}</b><p>{p.category} · {p.condition} · {p.city}</p><p className="muted">{p.description||'No description provided.'}</p><small>Seller ID: {p.seller_id}</small><small style={{display:'block'}}>Submitted: {p.created_at?new Date(p.created_at).toLocaleString('en-IN'):'Date unavailable'}</small><div className="admin-actions">{p.status!=='approved'&&<button className="approve" disabled={busy} onClick={()=>moderate(p.id,'approved')}><Check size={15}/> Approve</button>}{p.status!=='rejected'&&<button className="reject" disabled={busy} onClick={()=>moderate(p.id,'rejected')}><XCircle size={15}/> Reject</button>}</div></div></article>)}{!pending.filter(p=>adminTab==='all'||p.status===adminTab).length&&<div className="empty-state"><Package size={34}/><h3>No {adminTab==='all'?'':adminTab+' '}listings found</h3><p>New seller submissions will appear here when available.</p></div>}</div></>}</div></section>}

  {view==='adminjobs'&&<section className="section"><div className="container"><span className="eyebrow">EMPLOYMENT MODERATION</span><h1 className="page-title">Job approval dashboard</h1>{!isAdmin?<div className="panel">Admin access only.</div>:<div className="admin-list">{allJobs.map(j=><article className="admin-card" key={j.id}><div className="admin-photo"><Store/></div><div className="admin-info"><span className={`status ${j.status}`}>{j.status}</span><h3>{j.title}</h3><b>{j.company}</b><p>{j.location} · {j.type} · {j.salary}</p><p className="muted">{j.description}</p><small>Employer contact: {j.contact}</small><div className="admin-actions">{j.status!=='approved'&&<button className="approve" disabled={busy} onClick={()=>moderateJob(j.id,'approved')}><Check size={15}/> Approve</button>}{j.status!=='rejected'&&<button className="reject" disabled={busy} onClick={()=>moderateJob(j.id,'rejected')}><XCircle size={15}/> Reject</button>}</div></div></article>)}{!allJobs.length&&<p className="empty">No job posts yet.</p>}</div>}</div></section>}
  {view==='mychats'&&<section className="section"><div className="container"><span className="eyebrow">BUYER & SELLER MESSAGES</span><h1 className="page-title">My Chats</h1><button className="outline-btn" onClick={()=>setView('dashboard')}>← Back to dashboard</button><div className="admin-list" style={{marginTop:20}}>{myChats.map(c=>{const isBuyer=c.buyer_id===session?.user?.id;const product=Array.isArray(c.products)?c.products[0]:c.products;return <article className="admin-card" key={c.id}><div className="admin-photo"><MessageCircle/></div><div className="admin-info"><h3>{product?.title||'Product conversation'}</h3><p className="muted">{isBuyer?'You contacted the seller':'A buyer contacted you'}</p>{product?.price!=null&&<b>{money(product.price)}</b>}<div style={{marginTop:12}}><button className="primary" onClick={()=>openExistingChat(c)}>Open Chat <ArrowRight size={15}/></button></div></div></article>})}{!myChats.length&&<div className="empty-state"><MessageCircle size={34}/><h3>No conversations yet</h3><p>Open a product and tap “Chat with Seller” to start a conversation.</p><button className="primary" onClick={()=>nav('browse')}>Browse products</button></div>}</div></div></section>}

  {view==='chat'&&<section className="section"><div className="container" style={{maxWidth:760}}><button className="outline-btn" onClick={async()=>{await loadMyChats();setView('mychats');}}>← Back to My Chats</button><div className="panel" style={{marginTop:16,padding:0,overflow:'hidden'}}><div style={{padding:'16px 20px',borderBottom:'1px solid #e5e7eb'}}><span className="eyebrow">PHIRLO MESSAGES</span><h2 style={{margin:'6px 0 0'}}>{(()=>{const p=activeChat?.products;const product=Array.isArray(p)?p[0]:p;return product?.title||products.find(item=>item.id===activeChat?.product_id)?.title||'Product conversation';})()}</h2><small className="muted">Private conversation between buyer and seller</small></div><div style={{minHeight:300,maxHeight:440,overflowY:'auto',padding:16,display:'flex',flexDirection:'column',gap:10,background:'#f8fafc'}}>{chatMessages.map(m=><div key={m.id} style={{alignSelf:m.sender_id===session?.user?.id?'flex-end':'flex-start',maxWidth:'82%',background:m.sender_id===session?.user?.id?'#dff4e8':'#fff',border:'1px solid #e2e8f0',borderRadius:14,padding:'10px 13px',overflowWrap:'anywhere'}}><div>{m.message}</div><small style={{display:'block',marginTop:5,color:'#64748b',fontSize:11}}>{new Date(m.created_at).toLocaleString('en-IN')}</small></div>)}{!chatMessages.length&&<p className="muted" style={{textAlign:'center',margin:'auto'}}>No messages yet. Say hello!</p>}</div><form onSubmit={e=>{e.preventDefault();sendChatMessage();}} style={{display:'flex',gap:8,padding:12,borderTop:'1px solid #e5e7eb'}}><input value={chatText} onChange={e=>setChatText(e.target.value)} placeholder="Type your message..." maxLength={2000} style={{flex:1,minWidth:0,padding:'12px',border:'1px solid #cbd5e1',borderRadius:10}}/><button className="primary" type="submit" disabled={!chatText.trim()}>Send <MessageCircle size={15}/></button></form></div></div></section>}

  <nav className="mobile-bottom-nav" aria-label="Primary navigation">
    <button className={view==='home'?'active':''} onClick={()=>nav('home')}><House/><span>Home</span></button>
    <button className={view==='mychats'||view==='chat'?'active':''} onClick={async()=>{if(!session){setAuthOpen(true);return;}await loadMyChats();nav('mychats');}}><MessageCircle/><span>Chats</span></button>
    <button className="mobile-post" onClick={requireSeller}><span><Plus/></span><small>Post Ad</small></button>
    <button className={view==='dashboard'?'active':''} onClick={()=>session?nav('dashboard'):setAuthOpen(true)}><ClipboardList/><span>My Ads</span></button>
    <button type="button" className={view==='account'||view==='settings'?'active':''} aria-label="Open account" onClick={()=>nav('account')}><CircleUserRound/><span>Account</span></button>
  </nav>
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
