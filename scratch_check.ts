import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

// Read from .env.local manually
const envContent = readFileSync(".env.local", "utf-8");
let url = "";
let key = "";
for (const line of envContent.split("\n")) {
  if (line.startsWith("NEXT_PUBLIC_SUPABASE_URL=")) url = line.split("=")[1].trim();
  if (line.startsWith("SUPABASE_SERVICE_ROLE_KEY=")) key = line.substring("SUPABASE_SERVICE_ROLE_KEY=".length).trim();
}

const supabase = createClient(url, key);

async function check() {
  const { data, error } = await supabase
    .from("source_mappings")
    .select("*")
    .limit(5);

  if (error) {
    console.error(error);
  } else {
    console.dir(data, { depth: null });
  }
}

check();
