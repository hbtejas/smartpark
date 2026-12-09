import { Routes, Route } from "react-router-dom";
import { PrivateRoute, AdminRoute } from "../components/PrivateRoute";
import MainLayout from "../components/layout/MainLayout";

import Landing from "../pages/Landing";
import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import ParkingSlots from "../pages/ParkingSlots";
import VehicleEntry from "../pages/VehicleEntry";
import VehicleExit from "../pages/VehicleExit";
import Vehicles from "../pages/Vehicles";
import ParkingSessions from "../pages/ParkingSessions";
import Payments from "../pages/Payments";
import Reports from "../pages/Reports";
import Users from "../pages/Users";
import Settings from "../pages/Settings";
import NotFound from "../pages/NotFound";

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route element={<PrivateRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/parking-slots" element={<ParkingSlots />} />
          <Route path="/vehicle-entry" element={<VehicleEntry />} />
          <Route path="/vehicle-exit" element={<VehicleExit />} />
          <Route path="/vehicles" element={<Vehicles />} />
          <Route path="/parking-sessions" element={<ParkingSessions />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/reports" element={<Reports />} />
          <Route element={<AdminRoute />}>
            <Route path="/users" element={<Users />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
