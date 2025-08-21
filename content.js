// Content script that runs in Outlook pages - VERY EARLY
console.log('🚀 Outlook Interceptor: Content script loaded at document_start');

// Inject early interceptor script immediately
function injectEarlyInterceptor() {
  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('early-interceptor.js');
  script.onload = function() {
    console.log('✅ Early interceptor script loaded');
    this.remove();
  };
  script.onerror = function() {
    console.error('❌ Failed to load early interceptor script');
    this.remove();
  };
  
  (document.head || document.documentElement).appendChild(script);
}

// Inject immediately
injectEarlyInterceptor();

// Listen for early network captures from main thread
window.addEventListener('earlyNetworkCapture', (event) => {
  const data = event.detail;
  console.log('📥 Early network data captured:', data.url, data.status);
  
  // Send to background for analysis
  chrome.runtime.sendMessage({
    type: 'EARLY_NETWORK_DATA',
    data: data
  }).catch(err => {
    console.log('Could not send to background:', err);
  });
});

// Listen for messages from Web Workers
window.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'WORKER_NETWORK_CAPTURE') {
    const data = event.data.data;
    console.log('📥 Worker network data captured:', data.url, data.status);
    
    // Send to background for analysis (same format as earlyNetworkCapture)
    chrome.runtime.sendMessage({
      type: 'EARLY_NETWORK_DATA',
      data: data
    }).catch(err => {
      console.log('Could not send worker data to background:', err);
    });
  }
});