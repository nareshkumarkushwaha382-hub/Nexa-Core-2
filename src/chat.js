import { supabase } from './supabase.js';

const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const messagesContainer = document.getElementById('messages-container');
const chatHeaderName = document.getElementById('chat-header-name');
const chatHeaderUsername = document.getElementById('chat-header-username');

let currentUserId = null;
let activeRecipientId = null;
let activeChannel = null;
let renderedMessages = new Set();
let conversationClearKey = null;
let conversationSettingsKey = null;
let hiddenBefore = 0;

export function clearCurrentConversationLocally() {
  if (!conversationClearKey) return;
  hiddenBefore = Date.now();
  localStorage.setItem(conversationClearKey, String(hiddenBefore));
  renderedMessages.clear();
  messagesContainer.replaceChildren();
}

export function getCurrentConversationSettings() {
  if (!conversationSettingsKey) return {};
  try { return JSON.parse(localStorage.getItem(conversationSettingsKey) || '{}'); }
  catch { return {}; }
}

function showNotice(text) {
  const notice = document.createElement('p');
  notice.className = 'muted-text';
  notice.textContent = text;
  messagesContainer.appendChild(notice);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function renderMessage(message) {
  if (hiddenBefore && new Date(message.created_at).getTime() <= hiddenBefore) return;
  if (renderedMessages.has(String(message.id))) return;
  renderedMessages.add(String(message.id));

  const bubble = document.createElement('div');
  bubble.className = `message-bubble ${message.sender_id === currentUserId ? 'sent' : 'received'}`;

  const content = document.createElement('p');
  content.textContent = message.content;

  const timestamp = document.createElement('span');
  timestamp.className = 'timestamp';
  timestamp.textContent = new Date(message.created_at).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });

  bubble.append(content, timestamp);
  messagesContainer.appendChild(bubble);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

async function loadMessages(recipientId) {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .or(
      `and(sender_id.eq.${currentUserId},receiver_id.eq.${recipientId}),and(sender_id.eq.${recipientId},receiver_id.eq.${currentUserId})`
    )
    .order('created_at', { ascending: true });

  if (error) throw error;
  data.forEach(renderMessage);
}

async function sendMessage(event) {
  event.preventDefault();

  const content = messageInput.value.trim();
  if (!content) return;

  if (!currentUserId || !activeRecipientId) {
    showNotice('Select a person from the search results before sending a message.');
    return;
  }

  const sendingAs = currentUserId;
  const sendingTo = activeRecipientId;
  messageInput.disabled = true;

  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        sender_id: sendingAs,
        receiver_id: sendingTo,
        content
      })
      .select()
      .single();

    if (error) throw error;

    if (sendingAs === currentUserId && sendingTo === activeRecipientId) {
      renderMessage(data);
      messageInput.value = '';
    }
  } catch (error) {
    console.error('Message sending failed:', error);
    showNotice(`Message failed: ${error.message || 'Unknown Supabase error'}`);
  } finally {
    messageInput.disabled = false;
    messageInput.focus();
  }
}

// Attach the submit handler only once, even if another account signs in later.
if (messageForm) {
  messageForm.addEventListener('submit', sendMessage);
}

export function initChat(userId) {
  currentUserId = userId;
  activeRecipientId = null;

  if (activeChannel) {
    supabase.removeChannel(activeChannel);
    activeChannel = null;
  }

  return async function openConversation(user) {
    if (!user?.id || user.id === currentUserId) {
      showNotice('Choose another Nexa user to start a conversation.');
      return;
    }

    if (activeChannel) {
      await supabase.removeChannel(activeChannel);
      activeChannel = null;
    }

    activeRecipientId = user.id;
    conversationClearKey = `nexa-clear-${currentUserId}-${user.id}`;
    conversationSettingsKey = `nexa-chat-settings-${currentUserId}-${user.id}`;
    hiddenBefore = Number(localStorage.getItem(conversationClearKey) || 0);
    renderedMessages.clear();
    messagesContainer.replaceChildren();

    chatHeaderName.textContent = user.display_name || user.username || 'Nexa User';
    chatHeaderUsername.textContent = user.username ? `@${user.username}` : '';

    activeChannel = supabase
      .channel(`private-chat-${currentUserId}-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages'
        },
        payload => {
          const message = payload.new;
          const belongsToConversation =
            (message.sender_id === currentUserId && message.receiver_id === activeRecipientId) ||
            (message.sender_id === activeRecipientId && message.receiver_id === currentUserId);

          if (belongsToConversation) renderMessage(message);
        }
      )
      .subscribe();

    try {
      await loadMessages(user.id);
    } catch (error) {
      console.error('Message loading failed:', error);
      showNotice(`Could not load messages: ${error.message || 'Unknown Supabase error'}`);
    }
  };
}
