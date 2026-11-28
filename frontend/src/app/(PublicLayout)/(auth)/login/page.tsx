import { LoginForm } from "@/components/Auth/LoginForm";


export default function LoginPage() {
  return (
    <div className="flex flex-col items-center bg-muted px-6 py-8 md:px-10 md:py-10">
      <div className="w-full max-w-sm md:max-w-4xl">
        <LoginForm />
      </div>
    </div>
  )
}
