import { MessageInbox } from './components/messages/MessageInbox';

export async function MessagesPageView() {
  return <MessageInbox initialThreads={[]} />;
}
