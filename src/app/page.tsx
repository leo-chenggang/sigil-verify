// 首页：重定向到公开核验端（买家免登录，SIGIL Verify 灵魂入口）
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/cert");
}
