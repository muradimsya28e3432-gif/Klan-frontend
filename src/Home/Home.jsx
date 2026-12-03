import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet, Link } from 'react-router-dom';
import { fetchMe } from '../redux/authSlice';
import { fetchProfile } from '../redux/usersSlice';
import useRealtime from '../hooks/useRealtime';
import usePaymentReturn from '../hooks/usePaymentReturn';
import Header from '../components/Header';
import CreateClanModal from '../components/CreateClanModal';
import ChallengeModal from '../components/ChallengeModal';
import CreateGroupModal from '../components/CreateGroupModal';
import TopUpModal from '../components/TopUpModal';
import ReportModal from '../components/ReportModal';
import GiftConfirmModal from '../components/GiftConfirmModal';
import ClanRequestAlert from '../components/ClanRequestAlert';
import IncomingChallenges from '../components/IncomingChallenges';

export default function Home() {
  const dispatch = useDispatch();
  const token = useSelector((s) => s.auth.token);
  const modal = useSelector((s) => s.ui.modal);

  useEffect(() => {
    dispatch(fetchMe()).then((r) => { if (fetchMe.fulfilled.match(r)) dispatch(fetchProfile()); });
  }, [dispatch]);
  useRealtime(token);
  usePaymentReturn(); // Stripe-dan qayıdış

  return (
    <div className="text-white min-h-screen flex flex-col pb-[76px] md:pb-0">
      <Header />
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>

      {modal === 'createClan' && <CreateClanModal />}
      {(modal === 'challenge' || modal === 'createBattle') && <ChallengeModal />}
      {modal === 'createGroup' && <CreateGroupModal />}
      {modal === 'topUp' && <TopUpModal />}
      {modal === 'report' && <ReportModal />}
      {modal === 'giftConfirm' && <GiftConfirmModal />}
      <ClanRequestAlert />
      <IncomingChallenges />

      <footer className="text-center py-4 text-[13px] text-tx3 border-t border-line flex flex-wrap justify-center gap-x-4 gap-y-1">
        <span>© 2026 Klan.az</span>
        <Link to="/support" className="hover:text-white">Dəstək</Link>
        <span>Nəticələr açıqlanmış qaydalarla müəyyən edilir · mərc yoxdur</span>
      </footer>
    </div>
  );
}