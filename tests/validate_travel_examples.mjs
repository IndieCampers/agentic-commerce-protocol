import { readFileSync } from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const root = path.resolve(process.cwd());
const schemaDir = path.join(root, "spec", "json-schema");
const examplesDir = path.join(root, "examples");

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);

const common = JSON.parse(readFileSync(path.join(schemaDir, "schema.travel.common.json"), "utf8"));
const feed = JSON.parse(readFileSync(path.join(schemaDir, "schema.travel.feed.json"), "utf8"));
const checkout = JSON.parse(readFileSync(path.join(schemaDir, "schema.travel.checkout.json"), "utf8"));

ajv.addSchema(common, "common.json");
ajv.addSchema(feed, "feed.json");
ajv.addSchema(checkout, "checkout.json");

function validate(file, schemaKey) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  const v = ajv.getSchema(schemaKey);
  if (!v) throw new Error(`Schema not found: ${schemaKey}`);
  const ok = v(data);
  if (!ok) {
    console.error(`❌ ${file} failed:`, v.errors);
    process.exitCode = 1;
  } else {
    console.log(`✅ ${file} valid against ${schemaKey}`);
  }
}

validate(path.join(examplesDir, "examples.travel.feed.json"), "feed.json");
validate(path.join(examplesDir, "examples.travel.checkout.json"), "checkout.json");
