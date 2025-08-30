// Frontend logic for AetherChat

const els = {
    login: document.getElementById("login-screen"),
    chat: document.getElementById("chat-screen"),
    username: document.getElementById("username"),
    password: document.getElementById("password"),
    loginBtn: document.getElementById("login-btn"),
    loginError: document.getElementById("login-error"),
    chatBox: document.getElementById("chat-box"),
    input: document.getElementById("user-input"),
    send: document.getElementById("send-btn"),
    logout: document.getElementById("logout"),
    newChat: document.getElementById("new-chat")
  };
  
  let token = localStorage.getItem("jwt") || null;
  if (token) {
    showChat();
  } else {
    showLogin();
  }
  
  // UI transitions
  function showLogin(){
    els.chat.classList.add("hidden");
    els.login.classList.remove("hidden");
  }
  function showChat(){
    els.login.classList.add("hidden");
    els.chat.classList.remove("hidden");
    els.input.focus();
  }
  
  // Login handler
  els.loginBtn.addEventListener("click", doLogin);
  els.password.addEventListener("keydown", (e)=>{ if(e.key==="Enter") doLogin(); });
  
  async function doLogin(){
    els.loginError.textContent = "";
    const payload = {
      username: els.username.value.trim(),
      password: els.password.value
    };
    if(!payload.username || !payload.password){
      els.loginError.textContent = "Please enter username and password.";
      return;
    }
    try{
      const res = await fetch("/login", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if(!res.ok){
        els.loginError.textContent = data?.error || "Login failed";
        return;
      }
      token = data.token;
      localStorage.setItem("jwt", token);
      showChat();
    }catch(err){
      els.loginError.textContent = "Network error. Try again.";
    }
  }
  
  // Logout
  els.logout.addEventListener("click", () => {
    localStorage.removeItem("jwt");
    token = null;
    els.chatBox.innerHTML = "";
    els.username.value = "";
    els.password.value = "";
    showLogin();
  });
  
  // New chat clears messages
  els.newChat.addEventListener("click", () => {
    els.chatBox.innerHTML = "";
    addBot("New chat started. How can I help?");
  });
  
  // Send message
  els.send.addEventListener("click", sendMessage);
  els.input.addEventListener("keydown", (e)=> {
    if(e.key === "Enter"){
      e.preventDefault();
      sendMessage();
    }
  });
  
  let busy = false;
  
  async function sendMessage(){
    if(busy) return;
    const text = els.input.value.trim();
    if(!text) return;
  
    addUser(text);
    els.input.value = "";
    els.input.focus();
  
    // typing indicator
    const typingId = addTyping();
  
    busy = true;
    try{
      const res = await fetch("/api/chat", {
        method:"POST",
        headers:{
          "Content-Type":"application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ message: text })
      });
      const data = await res.json();
      removeTyping(typingId);
  
      if(!res.ok){
        addBot(`❌ ${data?.error || "Request failed"}`);
        if(res.status === 401){
          // token invalid
          localStorage.removeItem("jwt");
          token = null;
          addBot("Session expired. Please log in again.");
          setTimeout(showLogin, 600);
        }
        busy = false;
        return;
      }
      addBot(data.reply || "⚠️ No response.");
    }catch(err){
      removeTyping(typingId);
      addBot("❌ Network error.");
    }finally{
      busy = false;
    }
  }
  
  /* --------- Chat helpers ---------- */
  function addUser(text){
    addMsg(text, "user");
  }
  function addBot(text){
    addMsg(text, "bot");
  }
  function addMsg(text, who){
    const wrap = document.createElement("div");
    wrap.className = `msg ${who}`;
    wrap.textContent = text;
    els.chatBox.appendChild(wrap);
    // meta timestamp
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = new Date().toLocaleTimeString();
    els.chatBox.appendChild(meta);
    els.chatBox.scrollTop = els.chatBox.scrollHeight;
  }
  
  let typingCounter = 0;
  function addTyping(){
    typingCounter++;
    const id = `typing-${typingCounter}`;
    const wrap = document.createElement("div");
    wrap.className = "msg bot";
    wrap.id = id;
    wrap.innerHTML = `Typing <span class="typing"><span class="dot"></span><span class="dot"></span><span class="dot"></span></span>`;
    els.chatBox.appendChild(wrap);
    els.chatBox.scrollTop = els.chatBox.scrollHeight;
    return id;
  }
  function removeTyping(id){
    const el = document.getElementById(id);
    if(el) el.remove();
  }
  