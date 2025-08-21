// Early interceptor that runs immediately to catch all network requests
(function() {
  'use strict';
  
  console.log('⚡ Early interceptor loaded');
  
  // Store original functions
  const originalXHR = XMLHttpRequest;
  const originalFetch = window.fetch;
  const originalWorker = window.Worker;

  // Intercept Worker creation
  window.Worker = function(scriptURL, options) {
    const workerBlob = new Blob([`
      // Web Worker interceptor
      (function() {
        const originalWorkerFetch = fetch;
        
        // Intercept fetch in worker
        self.fetch = async function(...args) {
          const url = args[0]?.url || args[0];
          
          try {
            const response = await originalWorkerFetch.apply(this, args);
            
            if (url && (url.includes('service.svc?action=GetItem'))) {
              const responseClone = response.clone();
              const text = await responseClone.text();
              
              self.postMessage({
                type: 'WORKER_NETWORK_CAPTURE',
                data: {
                  url: url,
                  method: 'GET',
                  response: text,
                  status: response.status,
                  timestamp: Date.now()
                }
              });
            }
            
            return response;
          } catch (error) {
            console.error('Worker fetch error:', error);
            throw error;
          }
        };
      })();
      
      // Original worker code
      importScripts('${scriptURL}');
    `], { type: 'application/javascript' });
    
    const workerBlobUrl = URL.createObjectURL(workerBlob);
    const worker = new originalWorker(workerBlobUrl, options);
    
    // Clean up blob URL
    URL.revokeObjectURL(workerBlobUrl);
    
    return worker;
  };
  
  // Override XMLHttpRequest constructor
  window.XMLHttpRequest = function() {
    const xhr = new originalXHR();
    const originalOpen = xhr.open;
    const originalSend = xhr.send;
    
    xhr.open = function(method, url, ...args) {
      if (url.includes('service.svc?action=GetAttachmentDownloadToken') || 
          url.includes('service.svc?action=GetItem')) {
        console.log('🎯 Intercepting:', url);
      }
      
      this._interceptUrl = url;
      this._interceptMethod = method;
      return originalOpen.call(this, method, url, ...args);
    };
    
    xhr.send = function(data) {
      const url = this._interceptUrl || 'unknown';
      const method = this._interceptMethod || 'unknown';
      
      this.addEventListener('readystatechange', function() {
        if (this.readyState === 4 && 
            (url.includes('service.svc?action=GetAttachmentDownloadToken') || 
             url.includes('service.svc?action=GetItem'))) {
          window.dispatchEvent(new CustomEvent('earlyNetworkCapture', {
            detail: {
              url: url,
              method: method,
              response: this.responseText,
              status: this.status,
              timestamp: Date.now()
            }
          }));
        }
      });
      
      return originalSend.call(this, data);
    };
    
    return xhr;
  };
  
  // Copy static properties
  Object.setPrototypeOf(window.XMLHttpRequest, originalXHR);
  Object.setPrototypeOf(window.XMLHttpRequest.prototype, originalXHR.prototype);
  
  // Override Fetch API
  window.fetch = async function(...args) {
    const url = args[0]?.url || args[0];
    const options = args[1] || {};
    
    try {
      const response = await originalFetch.apply(this, args);
      
      if (url && (url.includes('service.svc?action=GetAttachmentDownloadToken') || 
                  url.includes('service.svc?action=GetItem'))) {
        const responseClone = response.clone();
        responseClone.text().then(text => {
          window.dispatchEvent(new CustomEvent('earlyNetworkCapture', {
            detail: {
              url: url,
              method: options.method || 'GET',
              response: text,
              status: response.status,
              timestamp: Date.now()
            }
          }));
        });
      }
      
      return response;
    } catch (error) {
      console.error('Early fetch error:', error);
      throw error;
    }
  };
  
  console.log('⚡ Network interception active');
})();