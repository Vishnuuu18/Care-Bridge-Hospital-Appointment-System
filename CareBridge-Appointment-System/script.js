/* INITIAL DATA */
if(!localStorage.getItem("doctors")){
  localStorage.setItem("doctors", JSON.stringify([
    {id:1, name:"Dr. Richard James", spec:"General Physician", fee:50, image:"images/doc1.png"},
    {id:2, name:"Dr. Emily Larson", spec:"Gynecologist", fee:60, image:"images/doc2.png"},
    {id:3, name:"Dr. Mark Evans", spec:"Pediatrician", fee:45, image:"images/doc3.png"}
  ]));
}

/* USERS */
if(!localStorage.getItem("users")){
  localStorage.setItem("users", JSON.stringify([]));
}

/* APPOINTMENTS */
if(!localStorage.getItem("appointments")){
  localStorage.setItem("appointments", JSON.stringify([]));
}


/* AUTH - signup/login are defined later (to support optional email and consistent flows) */


function adminLogin(){
  let e=document.getElementById("email").value;
  let p=document.getElementById("password").value;
  if(e==="admin@cambridge.com" && p==="admin123"){
    localStorage.setItem("admin","true");
    window.location="admin-dashboard.html";
  }else{
    alert("Invalid admin login");
  }
}

/* DOCTORS */
function loadDoctors(filter=""){
  let list = document.getElementById("doctorList");
  if(!list) return;
  list.innerHTML = "";
  let doctors = JSON.parse(localStorage.getItem("doctors"));
  doctors.filter(d => filter === "" || d.spec === filter)
    .forEach(d => {
      list.innerHTML += `
      <div class="card">
        <img src="${d.image}" alt="${d.name}" class="doctor-img">
        <h4>${d.name}</h4>
        <p>${d.spec}</p>
        <button class="btn" onclick="viewDoctor(${d.id})">View</button>
      </div>`;
    });
}


function viewDoctor(id){
  window.location="doctor-profile.html?id="+id;
}

/* Helper: parse a date string (YYYY-MM-DD) and a slot label into a JS Date */
function parseAppointmentDate(dateStr, slotStr){
  if(!dateStr) return null;
  const parts = dateStr.split('-').map(x=>parseInt(x,10));
  if(parts.length!==3) return null;
  let [year, month, day] = parts;
  let hour = 0, minute = 0;
  if(slotStr){
    const m = String(slotStr).match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
    if(m){
      hour = parseInt(m[1],10);
      minute = m[2] ? parseInt(m[2],10) : 0;
      const ampm = m[3];
      if(ampm){
        if(/AM/i.test(ampm)){
          if(hour===12) hour=0;
        } else if(/PM/i.test(ampm)){
          if(hour!==12) hour = hour+12;
        }
      }
    } else {
      // try HH:MM 24h format
      const m2 = String(slotStr).match(/(\d{1,2}):(\d{2})/);
      if(m2){ hour = parseInt(m2[1],10); minute = parseInt(m2[2],10); }
    }
  }
  return new Date(year, month-1, day, hour, minute, 0, 0);
}

/* PROFILE */
function loadProfile(){
  let params = new URLSearchParams(window.location.search);
  let id = parseInt(params.get("id"));
  let doctors = JSON.parse(localStorage.getItem("doctors"));
  let d = doctors.find(x => x.id === id);
  if(!d) return;

  document.getElementById("docName").innerText = d.name;
  document.getElementById("docSpec").innerText = d.spec;
  document.getElementById("docFee").innerText = "Appointment Fee: $" + d.fee;

  // Update the image
  let imgEl = document.querySelector(".appointment-left img");
  if(imgEl) imgEl.src = d.image;
}


function bookAppointment(){
  if(!localStorage.getItem("user")){
    alert("Please login to book appointment");
    window.location="signup.html";
    return;
  }
  alert("Appointment booked successfully!");
}

/* ADMIN */
function loadAdmin(){
  let list = document.getElementById("adminList");
  if(!list) return;

  list.innerHTML = "";
  JSON.parse(localStorage.getItem("doctors")).forEach(d => {
    list.innerHTML += `
      <div class="admin-doctor-row">
        <span>${d.name} (${d.spec})</span>
        <button onclick="removeDoctor(${d.id})">Remove</button>
      </div>
    `;
  });
}


function addDoctor() {
  let n = document.getElementById("name").value;
  let s = document.getElementById("spec").value;
  let f = document.getElementById("fee").value;
  let imgFile = document.getElementById("image").files[0];

  if(!n || !s || !f || !imgFile) {
    alert("Fill all fields and select an image");
    return;
  }

  let reader = new FileReader();
  reader.onload = function(e) {
    let imageData = e.target.result; // base64 string

    let doctors = JSON.parse(localStorage.getItem("doctors"));
    doctors.push({id: Date.now(), name:n, spec:s, fee:f, image:imageData});
    localStorage.setItem("doctors", JSON.stringify(doctors));

    loadAdmin();
    alert("Doctor added successfully!");
  }
  reader.readAsDataURL(imgFile); // converts image to base64
}

function removeDoctor(id){
  let d=JSON.parse(localStorage.getItem("doctors")).filter(x=>x.id!==id);
  localStorage.setItem("doctors",JSON.stringify(d));
  loadAdmin();
}


function openLogin(){
  document.getElementById("loginModal").style.display="flex";
}

function closeLogin(){
  document.getElementById("loginModal").style.display="none";
}

function loginUser() {
  try {
    const username = (document.getElementById('loginUsername') || {}).value || '';
    const password = (document.getElementById('loginPassword') || {}).value || '';
    if (!username || !password) {
      showToast('Please enter username and password', { success: false, duration: 8000 });
      return;
    }

    const users = JSON.parse(localStorage.getItem("users")) || [];

    // Allow login by username OR by email (case-insensitive for email)
    const lookup = username.trim();
    const lowerLookup = lookup.toLowerCase();
    const user = users.find(u => (
      (u.username === lookup) || (u.email && String(u.email).toLowerCase() === lowerLookup)
    ) && u.password === password);

    if (!user) {
      showToast('Invalid username/email or password', { success: false, duration: 8000 });
      return;
    }

    // Save logged-in user
    localStorage.setItem("loggedUser", JSON.stringify(user));

    showToast('Login successful', { success: true, duration: 8000 });
    window.location.href = "index.html";
  } catch (err) {
    console.error('loginUser error', err);
    showToast('Unexpected error during login', { success: false, duration: 8000 });
  }
}

/* OTP-based login helpers for standalone login page */
function generateOTP() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function startLoginWithOTP({email, username, password}){
  try {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    // match by username OR email, and password must match
    const user = users.find(u => (u.username === username || (u.email && u.email.toLowerCase() === (email || '').toLowerCase())) && u.password === password);
    console.debug('startLoginWithOTP: lookup', { email, username, foundUser: !!user });
    if(!user){
      showToast('Invalid credentials. Check username/email and password', { success: false, duration: 5000 });
      return;
    }

    // use stored email for sending OTP when available, otherwise fall back to provided email
    const targetEmail = (user.email && user.email.trim()) ? user.email.trim() : (email && email.trim());
    if(!targetEmail){
      showToast('No email available for this account. Cannot send OTP.', { success: false, duration: 5000 });
      return;
    }

    const code = generateOTP();
    const expires = Date.now() + 5 * 60 * 1000; // 5 minutes
    sessionStorage.setItem('login_otp_' + targetEmail, JSON.stringify({code, expires, username: user.username}));
    sessionStorage.setItem('pendingLogin', JSON.stringify({email: targetEmail, username: user.username}));

    // send OTP via sendEmail (simulated) and show toast
    const subject = 'Your CareBridge OTP code';
    const body = `Your OTP code is ${code}. It will expire in 5 minutes.`;
    sendEmail(targetEmail, subject, body);
    showToast('OTP sent to ' + targetEmail + ' (check email / simulated)', { success: true, duration: 6000 });
  } catch (err) {
    console.error('startLoginWithOTP error', err);
    showToast('Unable to start OTP login', { success: false });
  }
}

function verifyLoginOTP({email, code}){
  try {
    const data = JSON.parse(sessionStorage.getItem('login_otp_' + email) || 'null');
    const pending = JSON.parse(sessionStorage.getItem('pendingLogin') || 'null');
    if(!data || !pending) {
      showToast('No OTP request found. Please request OTP first.', { success: false });
      return;
    }
    if(String(code).trim() !== String(data.code)){
      showToast('Incorrect OTP. Please try again.', { success: false });
      return;
    }
    if(Date.now() > data.expires){
      showToast('OTP expired. Please request a new one.', { success: false });
      return;
    }

    // finalize login
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.username === pending.username && u.email === email);
    if(!user){
      showToast('User not found', { success: false });
      return;
    }
    localStorage.setItem('loggedUser', JSON.stringify(user));
    sessionStorage.removeItem('login_otp_' + email);
    sessionStorage.removeItem('pendingLogin');
    showToast('Login successful', { success: true, duration: 6000 });
    setTimeout(()=>{ window.location.href = 'index.html'; }, 800);
  } catch (err) {
    console.error('verifyLoginOTP error', err);
    showToast('OTP verification failed', { success: false });
  }
}



let selectedSlot=null;

function selectSlot(el){
  // prevent selecting disabled/past/booked slots
  if(!el) return;
  if (el.dataset && el.dataset.disabled === 'true'){
    showToast('This slot is not available', { success: false });
    return;
  }
  document.querySelectorAll(".slot").forEach(s=>s.classList.remove("active"));
  el.classList.add("active");
  selectedSlot = String(el.innerText || '').trim();
}

function checkUser(){
  const user = JSON.parse(localStorage.getItem("loggedUser"));
  const loginLink = document.getElementById("loginLink");
  const signupLink = document.getElementById("signupLink");
  const userMenu = document.getElementById("userMenu");

  if(user){
    if(loginLink) loginLink.style.display = "none";
    if(signupLink) signupLink.style.display = "none";
    if(userMenu) userMenu.style.display = "block";
  } else {
    if(loginLink) loginLink.style.display = "inline";
    if(signupLink) signupLink.style.display = "inline";
    if(userMenu) userMenu.style.display = "none";
  }
}



function toggleUserMenu(){
  const dropdown = document.getElementById("dropdown");
  dropdown.style.display =
    dropdown.style.display === "block" ? "none" : "block";
}

function logout(){
  try {
    // clear session / logged user (keep original behavior)
    localStorage.removeItem('loggedUser');
    sessionStorage.removeItem('cb_session');

    // show toast on logout
    if (typeof showToast === 'function') {
      showToast('You have been logged out', { success: true, duration: 5000 });
    }

    // existing redirect / UI update behavior
    // small delay so toast is visible before navigation
    setTimeout(() => {
      // original redirect logic (e.g. back to index)
      window.location.href = 'index.html';
    }, 700);
  } catch (err) {
    console.error('logout error', err);
    if (typeof showToast === 'function') showToast('Logout failed', { success: false, duration: 5000 });
  }
}



function goDoctors(){
  window.location="doctors.html";
}

function confirmAppointment(){
  let user = JSON.parse(localStorage.getItem("loggedUser"));
  if(!user){
    showToast("Please login to book appointment", { success: false });
    window.location="login.html";
    return;
  }

  let date = document.querySelector(".date-picker").value;
  if(!date || !selectedSlot){
    showToast("Select date & time slot", { success: false });
    return;
  }

  let params = new URLSearchParams(window.location.search);
  let doctorId = params.get("id");

  // ensure appointment datetime is in the future
  const apptDate = parseAppointmentDate(date, selectedSlot);
  if(!apptDate){
    showToast('Invalid date or time slot', { success: false });
    return;
  }
  const now = new Date();
  if(apptDate.getTime() <= now.getTime()){
    showToast('Cannot book for past time slots', { success: false });
    return;
  }

  let appointments = JSON.parse(localStorage.getItem("appointments") || '[]');

  // check availability for this doctor/date/slot (only non-cancelled appointments block)
  const already = appointments.find(a => String(a.doctorId) === String(doctorId) && a.date === date && String(a.slot).trim() === String(selectedSlot).trim() && !a.cancelled);
  if(already){
    showToast('Selected slot is already booked', { success: false });
    return;
  }

  const appt = {
    id: Date.now(),
    doctorId: String(doctorId),
    username: user.username,
    date,
    slot: selectedSlot,
    cancelled: false
  };

  appointments.push(appt);
  localStorage.setItem("appointments", JSON.stringify(appointments));

  showToast("Appointment booked successfully", { success: true });

  // send email notification to patient (best-effort)
  try {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const u = users.find(x => x.username === user.username);
    const patientEmail = u && u.email;
    if (patientEmail) {
      const subject = 'Appointment Confirmation';
      const body = `Dear ${u.name || u.username},\nYour appointment with doctor ID ${doctorId} is confirmed for ${date} at ${selectedSlot}.\nThank you.`;
      sendEmail(patientEmail, subject, body);
    }
  } catch (e) {
    console.error('send email on booking failed', e);
  }
}


function loadBookedSlots(){
  let params = new URLSearchParams(window.location.search);
  let doctorId = params.get("id");
  let date = document.querySelector(".date-picker").value;
  let appointments = JSON.parse(localStorage.getItem("appointments")) || [];
  if(!date) {
    // no date selected - make sure slots are enabled but not active
    document.querySelectorAll('.slot').forEach(s => {
      s.classList.remove('active'); s.style.opacity = '1'; s.dataset.disabled = 'false';
    });
    return;
  }

  const now = new Date();
  // appointments for this doctor and date (non-cancelled)
  const booked = appointments.filter(a => String(a.doctorId) === String(doctorId) && a.date === date && !a.cancelled);

  document.querySelectorAll('.slot').forEach(slot => {
    slot.classList.remove('active');
    const slotText = String(slot.innerText || '').trim();
    const slotDate = parseAppointmentDate(date, slotText);
    let disabled = false;

    // If slot time is in the past, disable it
    if (slotDate && slotDate.getTime() <= now.getTime()) disabled = true;

    // If already booked for this doctor/date/slot, disable it
    if (!disabled) {
      if (booked.some(a => String(a.slot || '').trim() === slotText)) disabled = true;
    }

    if (disabled) {
      // leave pointer events enabled so clicks can be intercepted and show a toast
      slot.style.opacity = '0.4';
      slot.dataset.disabled = 'true';
      slot.classList.remove('active');
      // set accessible attribute and tooltip text describing why disabled
      slot.setAttribute('aria-disabled', 'true');
      // prefer showing 'Already booked' over 'In the past' when both true
      const reason = (booked.some(a => String(a.slot || '').trim() === slotText)) ? 'Already booked' : 'This slot is in the past';
      slot.title = reason;
    } else {
      slot.style.opacity = '1';
      slot.dataset.disabled = 'false';
      slot.removeAttribute('aria-disabled');
      slot.title = '';
    }
  });
}
function adminLogout(){
  try {
    localStorage.removeItem('adminUser');
    sessionStorage.removeItem('cb_session');

    if (typeof showToast === 'function') {
      showToast('Admin signed out', { success: true, duration: 5000 });
    }

    setTimeout(() => {
      window.location.href = 'admin-login.html';
    }, 700);
  } catch (err) {
    console.error('adminLogout error', err);
    if (typeof showToast === 'function') showToast('Logout failed', { success: false, duration: 5000 });
  }
}

function toggleMenu(){
  let menu = document.getElementById("userMenu");
  menu.style.display = menu.style.display === "block" ? "none" : "block";
}

function logout(){
  try {
    // clear session / logged user (keep original behavior)
    localStorage.removeItem('loggedUser');
    sessionStorage.removeItem('cb_session');

    // show toast on logout
    if (typeof showToast === 'function') {
      showToast('You have been logged out', { success: true, duration: 5000 });
    }

    // existing redirect / UI update behavior
    // small delay so toast is visible before navigation
    setTimeout(() => {
      // original redirect logic (e.g. back to index)
      window.location.href = 'index.html';
    }, 700);
  } catch (err) {
    console.error('logout error', err);
    if (typeof showToast === 'function') showToast('Logout failed', { success: false, duration: 5000 });
  }
}

/* ================= ADMIN APPOINTMENTS ================= */
function loadAppointmentsAdmin(){
  let list=document.getElementById("appointmentList");
  if(!list) return;

  let appointments = JSON.parse(localStorage.getItem("appointments")) || [];
  let doctors = JSON.parse(localStorage.getItem("doctors")) || [];

  list.innerHTML="";
  appointments.forEach(a=>{
    let doc = doctors.find(d=>d.id==a.doctorId);
    if(!doc) return;

    let card = document.createElement("div");
    card.className = "appointment-card";
    if(a.cancelled) card.classList.add("cancelled");

    card.innerHTML = `
      <h4>${doc.name} (${doc.spec})</h4>
      <p>Patient: ${a.username}</p>
      <p>Date: ${a.date}</p>
      <p>Time: ${a.slot}</p>
      ${a.cancelled ? "<p style='color:red;font-weight:bold;'>Cancelled</p>" : ""}
    `;
    list.appendChild(card);
  });
}

/* ================= PATIENT APPOINTMENTS ================= */
function loadPatientAppointments() {
  const user = JSON.parse(localStorage.getItem("loggedUser"));
  const list = document.getElementById("appointmentList");

  if(!list) return; // container doesn’t exist

  list.innerHTML = ""; // clear previous

  if(!user) {
    list.innerHTML = `<p>Please login to see your appointments.</p>`;
    return;
  }

  let appointments = JSON.parse(localStorage.getItem("appointments")) || [];
  let doctors = JSON.parse(localStorage.getItem("doctors")) || [];

  let userAppointments = appointments.filter(a => a.username === user.username);

  if(userAppointments.length === 0) {
    list.innerHTML = `<p>No appointments found.</p>`;
    return;
  }

  userAppointments.forEach(a => {
    let doc = doctors.find(d => d.id == a.doctorId);
    if(!doc) return;

    let card = document.createElement("div");
    card.className = "appointment-card";
    if(a.cancelled) card.classList.add("cancelled");

    card.innerHTML = `
      <h4>${doc.name} (${doc.spec})</h4>
      <p>Date: ${a.date}</p>
      <p>Time: ${a.slot}</p>
      ${a.cancelled 
        ? "<p style='color:red;font-weight:bold;'>Cancelled</p>"
        : `<button onclick="cancelAppointment(${a.id})">Cancel</button>`}
    `;
    list.appendChild(card);
  });
}



function cancelAppointment(id) {
  try {
    let appointments = JSON.parse(localStorage.getItem("appointments")) || [];
    let index = appointments.findIndex(a => a.id === id);
    if (index === -1) return;

    const appt = appointments[index];

    // parse appointment date and slot into a Date object
    const apptDate = parseAppointmentDate(appt.date, appt.slot);
    if (!apptDate) {
      // fallback: allow cancellation if parsing fails
      appointments[index].cancelled = true;
      appointments[index].cancelledAt = new Date().toISOString();
      localStorage.setItem("appointments", JSON.stringify(appointments));
      showToast('Booking cancelled', { success: true });
      loadPatientAppointments();
      return;
    }

    const now = new Date();
    const diffMs = apptDate.getTime() - now.getTime();
    const hoursDiff = diffMs / (1000 * 60 * 60);

    // Allow cancellation only if appointment is 12 or more hours away
    if (hoursDiff < 12) {
      showToast('Cannot cancel booking less than 12 hours before appointment', { success: false, duration: 5000 });
      return;
    }

    // perform cancellation
    appointments[index].cancelled = true;
    appointments[index].cancelledAt = new Date().toISOString();
    localStorage.setItem("appointments", JSON.stringify(appointments));
    showToast('Booking cancelled', { success: true, duration: 4000 });
    // send cancellation email to patient if email available
    try {
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const u = users.find(x => x.username === appt.username);
      const patientEmail = u && u.email;
      if (patientEmail) {
        const subject = 'Appointment Cancelled';
        const body = `Dear ${u.name || u.username},\nYour appointment on ${appt.date} at ${appt.slot} has been cancelled.\nIf this is a mistake, please contact support.`;
        sendEmail(patientEmail, subject, body);
      }
    } catch (e) {
      console.error('send email on cancel failed', e);
    }
    loadPatientAppointments();
  } catch (err) {
    console.error('cancelAppointment error', err);
    showToast('Unable to cancel booking', { success: false });
  }
}





function viewDoctorAppointments(id){
  let list = document.getElementById("appointmentList");
  let appointments = JSON.parse(localStorage.getItem("appointments"));
  let doctors = JSON.parse(localStorage.getItem("doctors"));

  let doc = doctors.find(d=>d.id===id);
  list.innerHTML = `<h3>${doc.name} Appointments</h3>`;

  appointments.filter(a=>a.doctorId==id)
    .forEach(a=>{
      list.innerHTML += `
        <p>${a.username} | ${a.date} | ${a.slot}</p>
      `;
    });
}

function loadFilters(){
  let filterContainer = document.getElementById("filterContainer");
  if(!filterContainer) return;

  let doctors = JSON.parse(localStorage.getItem("doctors")) || [];

  // Get unique specializations
  let specs = [...new Set(doctors.map(d => d.spec))];

  // Add "All Doctors" button
  filterContainer.innerHTML = `<button class="filter-btn" onclick="loadDoctors('')">All Doctors</button>`;

  // Add buttons for each specialization
  specs.forEach(spec => {
    filterContainer.innerHTML += `<button class="filter-btn" onclick="loadDoctors('${spec}')">${spec}</button>`;
  });
}

/* Defensive toast + alert->toast replacement so pages using alerts get toasts instead */
(function () {
  // lightweight inline toast if toast.js not loaded yet
  if (typeof window.showToast !== 'function') {
    window.showToast = function (msg, opts) {
      opts = opts || {};
      const duration = typeof opts.duration === 'number' ? opts.duration : 2600;
      const success = typeof opts.success === 'boolean' ? opts.success : true;
      const id = '__inline_toast';
      let el = document.getElementById(id);
      if (!el) {
        el = document.createElement('div');
        el.id = id;
        Object.assign(el.style, {
          position: 'fixed',
          right: '16px',
          top: '16px',
          zIndex: 2147483647,
          minWidth: '180px',
          padding: '10px 14px',
          borderRadius: '6px',
          color: '#fff',
          fontFamily: 'Segoe UI, Roboto, Arial, sans-serif',
          boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
          transition: 'transform 0.24s ease, opacity 0.24s ease',
          transform: 'translateY(-8px)',
          opacity: '0',
          pointerEvents: 'none',
        });
        document.body.appendChild(el);
      }
      el.textContent = String(msg ?? '');
      el.style.background = success ? '#28a745' : '#d9534f';
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
      clearTimeout(el.__cb_toast_timer);
      el.__cb_toast_timer = setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(-8px)';
      }, duration);
    };
  }

  // Replace native alert globally to avoid blocking dialogs
  try {
    const errRegex = /error|failed|unable|not|incorrect|invalid|missing|no account|fail/i;
    window.alert = function (msg) {
      try {
        const text = String(msg ?? '');
        const isErr = errRegex.test(text);
        window.showToast(text, { success: !isErr, duration: 3000 });
        console.warn('alert() replaced by toast:', text);
      } catch (e) {
        console.warn('alert->toast replacement failed', e);
      }
    };
  } catch (e) {
    console.warn('Could not override alert', e);
  }
})();

// sendEmail helper: stores simulated sent emails and tries to open mailto (best-effort)

function sendEmail(to, subject, body) {
  try {
    if (!to) return;

    // Persist a record (optional)
    const sent = JSON.parse(localStorage.getItem('sentEmails') || '[]');
    const item = { to, subject, body, timestamp: new Date().toISOString() };
    sent.push(item);
    localStorage.setItem('sentEmails', JSON.stringify(sent));

    // Normalize and constrain
    const safeTo = String(to).trim();
    const safeSubject = String(subject ?? '').slice(0, 255); // keep short
    const safeBody = String(body ?? '')
      .replace(/\n/g, '%0D%0A') // line breaks for mailto
      .slice(0, 1500); // avoid extreme URL lengths

    const mailto = `mailto:${encodeURIComponent(safeTo)}?subject=${encodeURIComponent(safeSubject)}&body=${safeBody}`;

    // Open in same tab for mobile mail apps, or new tab for desktop
    const target = /Mobi|Android/i.test(navigator.userAgent) ? '_self' : '_blank';
    window.open(mailto, target);
  } catch (err) {
    console.error('sendEmail error', err);
  }
}

/* replace signup function to use showToast instead of alert */
function signup() {
  try {
    const name = (document.getElementById('name') || {}).value || '';
    const age = (document.getElementById('age') || {}).value || '';
  const username = (document.getElementById('username') || {}).value || '';
  const email = (document.getElementById('email') || {}).value || '';
  const password = (document.getElementById('password') || {}).value || '';
  const mobile = (document.getElementById('mobile') || {}).value || '';

    // basic validations
    if (!name || !username || !password) {
      showToast('Please fill all required fields', { success: false });
      return;
    }
    // phone validation: 10-15 digits
    const digits = mobile.replace(/\D/g, '');
    if (!digits || digits.length < 10 || digits.length > 15) {
      showToast('Enter a valid phone number (10–15 digits)', { success: false });
      (document.getElementById('mobile') || {}).focus();
      return;
    }

    // existing signup logic (create user object, save to localStorage)
    let users = JSON.parse(localStorage.getItem("users") || '[]');
    if (users.find(u => u.username === username)) {
      showToast("Username already exists", { success: false });
      return;
    }

    // if email provided, ensure it's not already used
    const emailNorm = String(email || '').trim().toLowerCase();
    if (emailNorm) {
      if (users.find(u => u.email && String(u.email).toLowerCase() === emailNorm)) {
        showToast('Email already registered', { success: false });
        return;
      }
    }

    const userObj = { name, age, username, password, mobile };
    if (emailNorm) userObj.email = emailNorm;

    users.push(userObj);
    localStorage.setItem("users", JSON.stringify(users));

    showToast('Signup successful', { success: true });
    window.location = "login.html";
  } catch (err) {
    console.error('signup error', err);
    showToast('Unexpected error during signup', { success: false });
  }
}

/* replace loginUser to show toast messages instead of alerts */
function loginUser() {
  try {
    const username = (document.getElementById('loginUsername') || {}).value || '';
    const password = (document.getElementById('loginPassword') || {}).value || '';
    if (!username || !password) {
      showToast('Please enter username and password', { success: false, duration: 2000 });
      return;
    }

    const users = JSON.parse(localStorage.getItem("users")) || [];

    // Allow login by username OR email (case-insensitive for email)
    const lookup = username.trim();
    const lowerLookup = lookup.toLowerCase();
    const user = users.find(u => (
      (u.username === lookup) || (u.email && String(u.email).toLowerCase() === lowerLookup)
    ) && u.password === password);

    if (!user) {
      showToast('Invalid username/email or password', { success: false, duration: 2000 });
      return;
    }

    // Save logged-in user
    localStorage.setItem("loggedUser", JSON.stringify(user));

    showToast('Login successful', { success: true, duration: 8000 });
    window.location.href = "index.html";
  } catch (err) {
    console.error('loginUser error', err);
    showToast('Unexpected error during login', { success: false, duration: 2000 });
  }
}

/* replace any direct alert uses inside booking flow with showToast */
/* example: bookAppointment or createBooking */
function bookAppointment() {
  try {
    // gather booking details
    // if validation fails:
    // showToast('Please select a doctor/date/time', { success: false });
    // return;

    // on success:
    showToast('Appointment booked and appointment details are sent to your mail', { success: true });
    // redirect to patient dashboard if user is patient
    try {
      const session = JSON.parse(localStorage.getItem('loggedUser') || 'null') || JSON.parse(sessionStorage.getItem('cb_session') || 'null');
      if (session && (session.role === 'patient' || session.username)) {
        setTimeout(() => { window.location.href = 'patient-dashboard.html'; }, 600);
      }
    } catch (_) {
      setTimeout(() => { window.location.href = 'patient-dashboard.html'; }, 600);
    }
    // ...existing code...
  } catch (err) {
    console.error('bookAppointment error', err);
    showToast('Unable to book appointment', { success: false });
  }
}

/* ============== DOCTOR AUTH & DASHBOARD ============== */
// initialize doctorUsers if missing (keeps default password doctor123)
function initDoctorUsers() {
  try {
    if (!localStorage.getItem('doctorUsers')) {
      const doctors = JSON.parse(localStorage.getItem('doctors') || '[]');
      const du = doctors.map(d => ({ id: d.id, password: 'doctor123' }));
      localStorage.setItem('doctorUsers', JSON.stringify(du));
    }
  } catch (e) {
    console.error('initDoctorUsers error', e);
  }
}

function doctorLogin(id, password) {
  try {
    initDoctorUsers();
    const du = JSON.parse(localStorage.getItem('doctorUsers') || '[]');
    const entry = du.find(x => Number(x.id) === Number(id));
    if (!entry || entry.password !== String(password)) {
      showToast('Invalid doctor or password', { success: false, duration: 5000 });
      return;
    }

    const doctors = JSON.parse(localStorage.getItem('doctors') || '[]');
    const doc = doctors.find(d => Number(d.id) === Number(id));
    localStorage.setItem('loggedDoctor', JSON.stringify({ id: doc.id, name: doc.name }));
    showToast('Login successful', { success: true, duration: 4000 });
    setTimeout(() => { window.location.href = 'doctor-dashboard.html'; }, 700);
  } catch (err) {
    console.error('doctorLogin error', err);
    showToast('Unable to login', { success: false });
  }
}

function loadDoctorDashboard() {
  try {
    const ld = JSON.parse(localStorage.getItem('loggedDoctor') || 'null');
    if (!ld) {
      window.location.href = 'doctor-login.html';
      return;
    }
    document.getElementById('docTitle').innerText = ld.name + ' — Dashboard';
    document.getElementById('docInfo').innerText = 'Signed in as: ' + ld.name;

    const appointments = JSON.parse(localStorage.getItem('appointments') || '[]');
    const doctors = JSON.parse(localStorage.getItem('doctors') || '[]');
    const container = document.getElementById('doctorAppointments');
    if (!container) return;
    container.innerHTML = '';

    const myAppts = appointments.filter(a => Number(a.doctorId) === Number(ld.id));
    if (myAppts.length === 0) {
      container.innerHTML = '<p>No appointments for you yet.</p>';
      return;
    }

    myAppts.sort((a,b)=> (a.date > b.date)?1:-1).forEach(a=>{
      const card = document.createElement('div');
      card.className = 'appointment-card';
      const patient = a.username || a.patient || 'Unknown';
      card.innerHTML = `
        <h4>Patient: ${patient}</h4>
        <p>Date: ${a.date}</p>
        <p>Time: ${a.slot}</p>
        <p>Status: ${a.cancelled ? '<strong style="color:red">Cancelled</strong>' : '<strong>Confirmed</strong>'}</p>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error('loadDoctorDashboard error', err);
  }
}

function doctorLogout(){
  try{
    localStorage.removeItem('loggedDoctor');
    showToast('Signed out', { success: true, duration: 3000 });
    setTimeout(()=>{ window.location.href = 'doctor-login.html'; }, 700);
  }catch(err){
    console.error('doctorLogout error', err);
    showToast('Logout failed', { success: false });
  }
}

