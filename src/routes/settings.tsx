import { createFileRoute, redirect } from '@tanstack/react-router'
import { User, Bell, Palette, Save } from 'lucide-react'

export const Route = createFileRoute('/settings')({
  component: Settings,
  // Require authentication
  beforeLoad: async ({ context }) => {
    if (!context.session) {
      throw redirect({ to: '/login' })
    }
  },
})

function Settings() {
  return (
    <div className="space-y-8 pb-20 max-w-4xl">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-outline-variant text-lg">Manage your preferences and account</p>
      </div>

      <div className="space-y-6">
        {/* Profile Section */}
        <div className="bg-surface-container-low p-8 rounded-[2.5rem] border-none shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-primary-container rounded-2xl text-primary">
                    <User className="w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-xl font-bold">Profile</h2>
                    <p className="text-outline-variant text-sm">Manage your personal information</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <label className="text-sm font-bold text-outline-variant ml-4">Display Name</label>
                    <input type="text" defaultValue="Admin User" className="w-full bg-surface-variant/50 border-none rounded-full py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all" />
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-bold text-outline-variant ml-4">Email Address</label>
                    <input type="email" defaultValue="admin@vpscope.dev" className="w-full bg-surface-variant/50 border-none rounded-full py-4 px-6 text-foreground focus:ring-2 focus:ring-primary focus:outline-none transition-all" />
                </div>
            </div>
        </div>

        {/* Notifications */}
        <div className="bg-surface-container-low p-8 rounded-[2.5rem] border-none shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
             <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-secondary-container rounded-2xl text-secondary">
                    <Bell className="w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-xl font-bold">Notifications</h2>
                    <p className="text-outline-variant text-sm">Configure how you receive alerts</p>
                </div>
            </div>

            <div className="space-y-4">
                {[
                    { title: 'Server Offline Alerts', desc: 'Get notified immediately when a server goes down' },
                    { title: 'High Resource Usage', desc: 'Alert when CPU or RAM exceeds 90%' },
                    { title: 'Weekly Reports', desc: 'Receive a summary of your infrastructure health' }
                ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-4 rounded-[1.5rem] hover:bg-surface-variant/30 transition-colors">
                        <div>
                            <h3 className="font-bold text-foreground">{item.title}</h3>
                            <p className="text-sm text-outline-variant">{item.desc}</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" defaultChecked className="sr-only peer" />
                            <div className="w-14 h-7 bg-surface-variant peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                    </div>
                ))}
            </div>
        </div>

        {/* Appearance */}
        <div className="bg-surface-container-low p-8 rounded-[2.5rem] border-none shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200">
             <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-tertiary-container rounded-2xl text-tertiary">
                    <Palette className="w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-xl font-bold">Appearance</h2>
                    <p className="text-outline-variant text-sm">Customize the look and feel</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 {['Dark', 'Light', 'System'].map((theme) => (
                     <button key={theme} className={`p-4 rounded-[1.5rem] border-2 text-center font-bold transition-all ${theme === 'Dark' ? 'border-primary bg-primary/10 text-primary' : 'border-transparent bg-surface-variant/50 text-foreground hover:bg-surface-variant'}`}>
                         {theme}
                     </button>
                 ))}
            </div>
        </div>

        <div className="flex justify-end pt-4">
            <button className="flex items-center gap-2 bg-primary text-primary-foreground px-8 py-4 rounded-full font-bold text-lg hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20">
                <Save className="w-5 h-5" />
                <span>Save Changes</span>
            </button>
        </div>
      </div>
    </div>
  )
}
