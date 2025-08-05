// hooks/useUserRole.ts
import { useEffect, useState } from "react";
import { auth, db } from "../config/firebaseConfig";
import { doc, onSnapshot } from "firebase/firestore";

export function useUserRole() {
  const [rol, setRol] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const unsubscribe = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setRol(data.role || "empleado");
      }
      setLoading(false);
    });

    return () => unsubscribe(); // Cleanup al desmontar
  }, []);

  return { rol, loading };
}
