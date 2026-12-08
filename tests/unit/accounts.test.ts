import {describe,it,expect} from "vitest";
import {hashPassword,verifyPassword} from "../../lib/password";
import {historySchema} from "../../lib/history";
describe("account credentials",()=>{it("salts are unique and invalid credentials fail",async()=>{
 const pw="correct horse battery", a=await hashPassword(pw), b=await hashPassword(pw);
 expect(a).not.toEqual(b);expect(await verifyPassword(pw,a)).toBe(true);expect(await verifyPassword("other",a)).toBe(false);
});});
describe("history import",()=>{it("rejects invalid dates and duplicate slugs",()=>{
 const row={slug:"two-sum",completedOn:"2024-02-29"};expect(historySchema.safeParse([row]).success).toBe(true);
 expect(historySchema.safeParse([row,row]).success).toBe(false);expect(historySchema.safeParse([{...row,completedOn:"2025-02-29"}]).success).toBe(false);
});});
