import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LeadPipelineWorkspace from '../../components/LeadPipelineWorkspace';
import { ExternalLink, Layers, PhoneCall } from 'lucide-react';

export default function AdminInquiries() {
  const { user } = useAuth();

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Layers className="w-5 h-5 text-indigo-400" />
          <div className="text-xs">
            <p className="font-bold">Dedicated Portals Active</p>
            <p className="text-slate-400">Share dedicated login links with your Lead Assignment Manager & Telecaller/Sales team</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/lead-admin/dashboard" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold">
            Open Lead Assignment Panel <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <Link to="/staff/login" target="_blank" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold">
            <PhoneCall className="w-3.5 h-3.5" /> Staff Login Link
          </Link>
        </div>
      </div>

      <LeadPipelineWorkspace mode="super_admin" user={user} />
    </div>
  );
}
