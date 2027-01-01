const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");
dotenv.config({ path: ".env.local" });
dotenv.config();

async function test() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.");
    process.exit(1);
  }

  console.log("Supabase configuration detected. Running connectivity check...");
  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  try {
    const { data, error } = await supabase
      .from("dilemmas")
      .insert([
        {
          dilemma: "Test Dilemma",
          recommendation: "Test Recommendation",
          confidence: 99.9,
          perspectives: [{ name: "Logic", value: 100, impact: "High" }],
        },
      ])
      .select();

    if (error) {
      console.error("Supabase Error:", error.message);
      process.exitCode = 1;
    } else {
      console.log("Success! Inserted test row count:", Array.isArray(data) ? data.length : 1);
    }
  } catch (err) {
    console.error("Exception:", err.message);
    process.exitCode = 1;
  }
}

test();
