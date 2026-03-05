import { BrowserRouter as Router, Routes, Route } from "react-router";
import HomePage from "@/react-app/pages/Home";
import CheckInPage from "@/react-app/pages/CheckIn";
import CheckOutPage from "@/react-app/pages/CheckOut";
import OverviewPage from "@/react-app/pages/Overview";
import SettingsPage from "@/react-app/pages/Settings";
import ActivityPage from "@/react-app/pages/Activity";
import StockLevelsPage from "@/react-app/pages/StockLevels";
import MassScanPage from "@/react-app/pages/MassScan";
import DeviceDetailPage from "@/react-app/pages/DeviceDetail";
import WorkOrdersPage from "@/react-app/pages/WorkOrders";
import QRCodesPage from "@/react-app/pages/QRCodes";
import AuthGate from "@/react-app/components/AuthGate";

export default function App() {
  return (
    <AuthGate>
      <Router>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/check-in" element={<CheckInPage />} />
          <Route path="/check-out" element={<CheckOutPage />} />
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/activity" element={<ActivityPage />} />
          <Route path="/stock-levels" element={<StockLevelsPage />} />
          <Route path="/mass-scan" element={<MassScanPage />} />
          <Route path="/work-orders" element={<WorkOrdersPage />} />
          <Route path="/device/:id" element={<DeviceDetailPage />} />
          <Route path="/qr-codes" element={<QRCodesPage />} />
        </Routes>
      </Router>
    </AuthGate>
  );
}
