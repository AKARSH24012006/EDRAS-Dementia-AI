import { Hero } from './ui';
import { useBrain } from '../lib/brain';

export default function AccessDenied({ onReturnToPatientSpace, onSwitchToDoctorLogin }) {
  useBrain({ opacity: 0.5 });
  return (
    <Hero title="This page is for clinicians." actions={<><button onClick={onReturnToPatientSpace} className="s-btn s-btn-main">Go to My Space</button><button onClick={onSwitchToDoctorLogin} className="s-btn s-btn-line">Sign in as a clinician</button></>}>
      You're signed in as a patient, so other people's scans and records stay closed. Your own results are in My Space.
    </Hero>
  );
}
