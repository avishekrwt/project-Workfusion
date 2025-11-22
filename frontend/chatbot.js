// chatbot.js
function initializeChatbot() {
    const toggleButton = document.getElementById('chat-toggle');
    const chatContainer = document.getElementById('chatbot-container');
    
    if (!toggleButton || !chatContainer) return;
  
    // Check localStorage for chat state
    const chatWasOpen = localStorage.getItem('chatOpen') === 'true';
    if (chatWasOpen) {
      chatContainer.style.display = 'block';
      toggleButton.textContent = '✕';
      toggleButton.style.background = '#f44336';
    }
    
    toggleButton.addEventListener('click', function() {
      if (chatContainer.style.display === 'none' || !chatContainer.style.display) {
        chatContainer.style.display = 'block';
        toggleButton.textContent = '✕';
        toggleButton.style.background = '#f44336';
        localStorage.setItem('chatOpen', 'true');
      } else {
        chatContainer.style.display = 'none';
        toggleButton.textContent = '💬';
        toggleButton.style.background = '#4CAF50';
        localStorage.setItem('chatOpen', 'false');
      }
    });
  }
  
  // Initialize when DOM is loaded
  document.addEventListener('DOMContentLoaded', initializeChatbot);
  window.initializeChatbot = initializeChatbot;