// Runs supabase/tests/*.test.sql against the linked hosted project without Docker.
//
// `supabase test db` needs Docker for pg_prove, and `supabase db query` returns only the last
// statement's result. So each test file is split into statements and handed to a temporary
// function that runs them inside a block that always ends in an exception. That rolls back
// every change the tests made (rows, the pgTAP extension, role switches), while the TAP output
// is kept in a PL/pgSQL variable (variables aren't transactional) and returned as rows.
//
// Usage: pnpm db:test:remote [--yes] [file ...]
// The Supabase CLI asks before touching a hosted project; --yes answers for you.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

const args = process.argv.slice(2);
const yes = args.includes("--yes");
const files = args.filter((a) => a !== "--yes");
const testDir = join(process.cwd(), "supabase", "tests");
const targets = files.length
  ? files
  : readdirSync(testDir).filter((f) => f.endsWith(".test.sql")).map((f) => join(testDir, f));

/** Splits SQL into statements, respecting quotes, dollar quotes and comments. */
function splitStatements(sql) {
  const statements = [];
  let current = "";
  let i = 0;
  while (i < sql.length) {
    const rest = sql.slice(i);
    if (rest.startsWith("--")) {
      const end = sql.indexOf("\n", i);
      i = end === -1 ? sql.length : end + 1;
      current += "\n";
      continue;
    }
    if (sql[i] === "'") {
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === "'" && sql[j + 1] === "'") j += 2;
        else if (sql[j] === "'") break;
        else j++;
      }
      current += sql.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    const dollar = /^\$[A-Za-z_]*\$/.exec(rest);
    if (dollar) {
      const tag = dollar[0];
      const end = sql.indexOf(tag, i + tag.length);
      const stop = end === -1 ? sql.length : end + tag.length;
      current += sql.slice(i, stop);
      i = stop;
      continue;
    }
    if (sql[i] === ";") {
      if (current.trim()) statements.push(current.trim());
      current = "";
      i++;
      continue;
    }
    current += sql[i];
    i++;
  }
  if (current.trim()) statements.push(current.trim());
  // The runner owns the transaction.
  return statements.filter((s) => !/^(begin|rollback|commit)$/i.test(s));
}

function buildScript(sql) {
  const literals = splitStatements(sql).map((s, n) => {
    const tag = `$tap_${n}$`;
    if (s.includes(tag)) throw new Error(`Statement ${n} contains ${tag}`);
    return `${tag}${s}${tag}`;
  });

  return `create or replace function pg_temp.run_tap(p_statements text[])
returns setof text
language plpgsql
as $run$
declare
  v_out text[] := '{}';
  v_statement text;
  v_result text;
begin
  begin
    foreach v_statement in array p_statements loop
      if v_statement ~* '^select\\s' then
        execute 'select string_agg(x::text, E''\\n'') from (' || v_statement || ') as q (x)' into v_result;
        v_out := v_out || coalesce(v_result, '');
      else
        execute v_statement;
      end if;
    end loop;
    raise exception 'tap_rollback';
  exception when others then
    if sqlerrm <> 'tap_rollback' then
      v_out := v_out || ('# error: ' || sqlerrm) || ('# in: ' || left(v_statement, 300));
    end if;
  end;
  return query select unnest(v_out);
end;
$run$;

select line from pg_temp.run_tap(array[
${literals.join(",\n")}
]::text[]) as t (line);
`;
}

function run(file) {
  const dir = mkdtempSync(join(tmpdir(), "datcha-tap-"));
  const wrapped = join(dir, basename(file));
  writeFileSync(wrapped, buildScript(readFileSync(file, "utf8")));

  const cli = ["exec", "supabase", "db", "query", "--remote", "-f", wrapped, "--output-format", "json"];
  if (yes) cli.push("--yes");

  let output = "";
  try {
    output = execFileSync("pnpm", cli, {
      encoding: "utf8",
      shell: process.platform === "win32",
      stdio: ["inherit", "pipe", "pipe"],
      maxBuffer: 32 * 1024 * 1024,
    });
  } catch (error) {
    console.error(`\n${basename(file)}: the query failed.\n${`${error.stdout ?? ""}${error.stderr ?? ""}`.trim()}`);
    return false;
  }

  const json = output.slice(output.indexOf("{"));
  const rows = JSON.parse(json).rows ?? [];
  const tap = rows
    .flatMap((r) => String(r.line ?? "").split("\n"))
    .filter((line) => /^(ok|not ok|1\.\.|#)/.test(line.trim()) || line.startsWith("    "));

  console.log(`\n# ${basename(file)}`);
  console.log(tap.join("\n"));

  const plan = tap.find((l) => l.startsWith("1.."));
  const planned = plan ? Number(plan.slice(3)) : NaN;
  const passed = tap.filter((l) => l.startsWith("ok ")).length;
  const failed = tap.filter((l) => l.startsWith("not ok") || l.startsWith("# error")).length;
  return failed === 0 && passed === planned;
}

let allPassed = true;
for (const file of targets) {
  if (!run(file)) allPassed = false;
}
console.log(allPassed ? "\nAll test files passed." : "\nSome tests failed.");
process.exit(allPassed ? 0 : 1);
