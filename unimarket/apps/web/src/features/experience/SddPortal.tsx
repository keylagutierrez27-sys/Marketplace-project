import {SddPortalView} from '../../ui/ported/SddPortalView';
export function SddPortal(){return <div className="sdd-portal"><SddPortalView onNavigate={()=>{location.hash='/inicio';}}/></div>;}
