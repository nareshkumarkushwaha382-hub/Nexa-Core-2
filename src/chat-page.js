import { getCurrentSession } from './auth.js';
import { initChat } from './chat.js';

const params = new URLSearchParams(window.location.search);
const recipientId = params.get('user');
const username = params.get('username') || '';
const displayName = params.get('name') || username || 'Nexa User';

const status = document.getElementById('chat-page-status');
const backButton = document.getElementById('back-to-chats');

backButton.addEventListener('click', () => {
  window.location.href = './index.html';
});

async function startChatPage() {
  if (!recipientId) {
    status.textContent = 'No conversation was selected.';
    return;
  }

  try {
    const session = await getCurrentSession();
    if (!session?.user) {
      window.location.href = './index.html';
      return;
    }

    const openConversation = initChat(session.user.id);
    await openConversation({
      id: recipientId,
      username,
      display_name: displayName
    });
  } catch (error) {
    console.error('Could not open chat page:', error);
    status.textContent = 'Could not open this conversation. Please return to Chats.';
  }
}

startChatPage();
