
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

function renderMessage(message) {
  if (renderedMessages.has(message.id)) return;

  renderedMessages.add(message.id);

  const isSent = message.sender_id === currentUserId;

  const bubble = document.createElement('div');
  bubble.className = `message-bubble ${isSent ? 'sent' : 'received'}`;

  const content = document.createElement('p');
  content.textContent = message.content;

  const timestamp = document.createElement('span');
  timestamp.className = 'timestamp';

  timestamp.textContent = new Date(
    message.created_at
  ).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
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

  if (!content || !activeRecipientId) return;

  messageInput.disabled = true;

  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        sender_id: currentUserId,
        receiver_id: activeRecipientId,
        content
      })
      .select()
      .single();

    if (error) throw error;

    renderMessage(data);
    messageInput.value = '';
  } catch (error) {
    console.error('Message sending failed:', error);
    alert('Message could not be sent. Please try again.');
  } finally {
    messageInput.disabled = false;
    messageInput.focus();
  }
}

export function initChat(userId) {
  currentUserId = userId;

  messageForm.addEventListener('submit', sendMessage);

  return async function openConversation(user) {
    if (activeChannel) {
      await supabase.removeChannel(activeChannel);
      activeChannel = null;
    }

    activeRecipientId = user.id;
    renderedMessages.clear();
    messagesContainer.replaceChildren();

    chatHeaderName.textContent =
      user.display_name || user.username || 'Nexa User';

    chatHeaderUsername.textContent =
      user.username ? `@${user.username}` : '';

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
            (
              message.sender_id === currentUserId &&
              message.receiver_id === activeRecipientId
            ) ||
            (
              message.sender_id === activeRecipientId &&
              message.receiver_id === currentUserId
            );

          if (belongsToConversation) {
            renderMessage(message);
          }
        }
      )
      .subscribe();

    try {
      await loadMessages(user.id);
    } catch (error) {
      console.error('Message loading failed:', error);

      const notice = document.createElement('p');
      notice.className = 'muted-text';
      notice.textContent = 'Unable to load messages.';
      messagesContainer.appendChild(notice);
    }
  };
}
