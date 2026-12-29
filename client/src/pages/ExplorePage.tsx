import { Navigate, useParams } from "react-router-dom";

export function ExplorePage() {
  useParams();
  return <Navigate to="/library" replace />;
}
