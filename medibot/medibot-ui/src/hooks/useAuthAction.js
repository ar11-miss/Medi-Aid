import { useState } from "react";

import { friendlyAuthError } from "../services/auth";

export function useAuthAction() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const runAuthAction = async (action) => {
    setLoading(true);
    setError("");
    try {
      await action();
    } catch (authError) {
      setError(friendlyAuthError(authError.code));
    } finally {
      setLoading(false);
    }
  };

  return { error, loading, runAuthAction, setError };
}
