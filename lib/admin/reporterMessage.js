// Direct message from an admin to the person who filed a report (#416). It
// writes the same rows as the app's MessageService.sendText: the shared 1:1
// conversation, the message, the inbox preview, and the notification that
// triggers the push. Replies land in the admin's Messages in the app.

/** Sends `text` from the signed-in admin to `recipientId`. */
export async function sendReporterMessage(client, recipientId, text) {
  const content = text.trim();
  if (!content) return { ok: false, error: 'Write a message first.' };

  const { data: sessionData } = await client.auth.getSession();
  const senderId = sessionData.session?.user.id;
  if (!senderId) return { ok: false, error: 'Your sign-in expired. Sign in again.' };
  if (senderId === recipientId) return { ok: false, error: 'You filed this report yourself.' };

  const { data: conversationId, error: conversationError } = await client.rpc(
    'get_or_create_conversation',
    { p_user1_id: senderId, p_user2_id: recipientId }
  );
  if (conversationError || !conversationId) {
    return { ok: false, error: conversationError?.message ?? 'Could not open the conversation.' };
  }

  const { error: messageError } = await client
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id: senderId, content });
  if (messageError) return { ok: false, error: messageError.message };

  // The message is delivered from here on, so a failure below must not read as
  // "not sent" (the admin would send it twice). Report it as a warning instead.
  const { error: previewError } = await client
    .from('conversations')
    .update({ last_message: content })
    .eq('id', conversationId);

  const { data: sender } = await client
    .from('users_public')
    .select('display_name, username')
    .eq('id', senderId)
    .maybeSingle();
  const senderName = sender?.display_name || sender?.username || 'Tatulogue';
  const { error: notificationError } = await client.from('notifications').insert({
    user_id: recipientId,
    actor_id: senderId,
    type: 'message',
    entity_type: 'conversation',
    entity_id: conversationId,
    message: `${senderName}: ${content}`,
  });

  if (notificationError) {
    return { ok: true, warning: 'Sent, but the notification to their phone failed.' };
  }
  if (previewError) {
    return { ok: true, warning: 'Sent, but their inbox preview may show an older message.' };
  }
  return { ok: true };
}
