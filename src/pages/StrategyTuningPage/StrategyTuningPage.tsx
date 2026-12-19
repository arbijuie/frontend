import { Navigate } from "react-router-dom";
import { DISPLAY_ALERTS_STYLE_PATH } from "../../lib/navigation";

/** Legacy More item — Style presets + meaning groups live under Display & alerts. */
const StrategyTuningPage = () => <Navigate to={DISPLAY_ALERTS_STYLE_PATH} replace />;

export default StrategyTuningPage;
