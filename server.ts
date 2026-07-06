import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import fs from "fs";

const app = express();
const PORT = 3000;

app.use(express.json());

// Path to securely store secret key on disk in backend (added to .gitignore)
const SECRET_KEY_FILE = path.join(process.cwd(), "paystack_secret.json");

// Helper to get secret key from environment OR local disk storage
function getPaystackSecretKey(): string {
  // 1. Try environment variable (recommended for cloud production deployments)
  if (process.env.PAYSTACK_SECRET_KEY) {
    return process.env.PAYSTACK_SECRET_KEY;
  }
  
  // 2. Try secure disk file (configured by admin dynamically)
  if (fs.existsSync(SECRET_KEY_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(SECRET_KEY_FILE, "utf-8"));
      if (data && data.secret_key) {
        return data.secret_key;
      }
    } catch (e) {
      console.error("Failed reading secure secret key file:", e);
    }
  }

  // 3. Fallback to default sandboxed credential (for testing)
  return "sk_test_d6934c9c1b48b11eb1ef23fbb54f3b7b80db268c";
}

// Check if secret key has been configured (either in env or local file)
app.get("/api/paystack/has-secret", (req, res) => {
  const isEnvSet = !!process.env.PAYSTACK_SECRET_KEY;
  const isDiskSet = fs.existsSync(SECRET_KEY_FILE);
  res.json({ configured: isEnvSet || isDiskSet });
});

// Admin save endpoint - writes the secret key securely to disk (never exposed to client)
app.post("/api/paystack/save-secret", (req, res) => {
  const { secret_key } = req.body;
  if (!secret_key) {
    return res.status(400).json({ error: "Secret key is required." });
  }

  try {
    fs.writeFileSync(
      SECRET_KEY_FILE,
      JSON.stringify({ secret_key: secret_key.trim(), updated_at: new Date().toISOString() }),
      "utf-8"
    );
    return res.json({ success: true, message: "Secret key securely stored in backend." });
  } catch (error: any) {
    console.error("Failed saving secret key:", error);
    return res.status(500).json({ error: "Failed to write secret key to disk." });
  }
});

// Secure verify transaction endpoint - proxies request to Paystack with backend-held secret key
app.post("/api/paystack/verify", async (req, res) => {
  const { reference } = req.body;
  if (!reference) {
    return res.status(400).json({ error: "Transaction reference is required." });
  }

  const secretKey = getPaystackSecretKey();

  try {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();
    return res.json(data);
  } catch (error: any) {
    console.error("Paystack verification proxy error:", error);
    return res.status(500).json({ error: "Failed to connect to Paystack API gateway." });
  }
});

// Lazy-initialize Supabase client on backend using service role key to bypass RLS securely
import { createClient } from "@supabase/supabase-js";
let supabaseClient: any = null;

function getSupabaseClient() {
  if (!supabaseClient) {
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;
    if (!supabaseUrl || !supabaseSecretKey) {
      throw new Error("Supabase credentials not fully configured in backend environment.");
    }
    supabaseClient = createClient(supabaseUrl, supabaseSecretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
  }
  return supabaseClient;
}

// Check if Supabase connection is configured
app.get("/api/supabase/status", (req, res) => {
  const isUrlSet = !!process.env.VITE_SUPABASE_URL;
  const isSecretSet = !!process.env.SUPABASE_SECRET_KEY;
  res.json({ configured: isUrlSet && isSecretSet });
});

// Securely load state from Supabase bypassing RLS on server
app.get("/api/supabase/state", async (req, res) => {
  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('school_state')
      .select('state')
      .eq('id', 'nigeria_sms')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // Document does not exist yet - return null to let the app bootstrap it
        return res.json({ state: null });
      }
      console.warn("Failed loading state from Supabase:", error.message);
      return res.status(500).json({ error: error.message });
    }

    return res.json({ state: data?.state || null });
  } catch (err: any) {
    console.error("Error in GET /api/supabase/state:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

// Securely save state to Supabase bypassing RLS on server
app.post("/api/supabase/state", async (req, res) => {
  try {
    const { state } = req.body;
    if (!state) {
      return res.status(400).json({ error: "State data is required." });
    }

    const client = getSupabaseClient();
    const { error } = await client
      .from('school_state')
      .upsert({
        id: 'nigeria_sms',
        state: state,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });

    if (error) {
      console.error("Failed saving state to Supabase:", error.message);
      return res.status(500).json({ error: error.message });
    }

    return res.json({ success: true });
  } catch (err: any) {
    console.error("Error in POST /api/supabase/state:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

// Mounting Vite dev server or serving static files
const startServer = async () => {
  if (process.env.NODE_ENV !== "production" && !process.env.DISABLE_HMR) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[FULLSTACK CORE] Server successfully running on http://0.0.0.0:${PORT}`);
  });
};

startServer();
