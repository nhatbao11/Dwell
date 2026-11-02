import { getViewingAppointments } from './data/account.server';
import { ViewingsBoard } from './components/viewings/ViewingsBoard';

export async function ViewingsPageView() {
  return <ViewingsBoard {...await getViewingAppointments()} />;
}
