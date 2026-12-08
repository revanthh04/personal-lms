import { AccountForm } from "@/components/account-form";
export default function Page({searchParams}:{searchParams:{error?:string}}) { return <AccountForm mode="login" error={searchParams.error}/>; }
