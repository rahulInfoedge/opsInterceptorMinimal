let downloadToken = "";

async function logAttachment(attachmentId, authToken) {
  const baseUrl = 'https://attachments.office.net/owa/rahul.soni%40iimjobs.com/service.svc/s/DownloadMessage';
  const downloadUrl = new URL(baseUrl);
  downloadUrl.searchParams.append('id', attachmentId);
  downloadUrl.searchParams.append('outputFormat', '0');
  downloadUrl.searchParams.append('token', authToken);

  try {
    const response = await fetch(downloadUrl.toString(), {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        'Accept': '*/*',
        'Cache-Control': 'no-cache'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const text = await response.text();
    console.log('Response:', text.substring(0, 3) + '...');
  } catch (error) {
    console.error('Error getting attachment:', error);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'EARLY_NETWORK_DATA') {
    console.log('📨 Received early network data:', message.data);

    if (message.data.url.includes('service.svc?action=GetAttachmentDownloadToken')) {
      let responseData = typeof message.data.response === 'string' 
        ? JSON.parse(message.data.response) 
        : message.data.response;
      downloadToken = responseData;
    }

    if(message.data.url.includes('service.svc?action=GetItem')) {
      let responseData1 = typeof message.data.response === 'string' 
        ? JSON.parse(message.data.response) 
        : message.data.response;
      let messageId = responseData1?.Body?.ResponseMessages?.Items?.[0]?.Items?.[0]?.ItemId?.Id;
      console.log('📨 Got message ID:', messageId);
      if(messageId && downloadToken) {
        console.log('Getting attachment:', messageId);
        logAttachment(messageId, downloadToken);
      } else {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icon.png',
          title: 'Preparing Attachment',
          message: 'Please wait...'
          });
      }
    }
    
    sendResponse({ success: true });
    return true;
  }
});
