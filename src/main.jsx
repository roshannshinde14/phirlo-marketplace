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
<section className="section"><div className="container sell-banner"><div><span className="eyebrow light
