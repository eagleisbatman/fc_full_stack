'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import {
  Settings,
  User,
  Key,
  Shield,
  Bell,
  Palette,
  Globe,
  Sprout,
  MapPin,
  Droplets,
  Sun,
  Info,
  ChevronRight,
  Check,
  Leaf,
  CloudRain,
  Bug,
  TrendingUp,
  BarChart3,
  Database,
  Camera,
  Clock
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';

const settingsSections = [
  {
    id: 'profile',
    label: 'Farm Profile',
    icon: Sprout,
    description: 'Farm information',
    color: 'text-green-600 dark:text-green-500'
  },
  {
    id: 'farm',
    label: 'Farm Settings',
    icon: MapPin,
    description: 'Location & crops',
    color: 'text-orange-600 dark:text-orange-500'
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell,
    description: 'Alerts & updates',
    color: 'text-blue-600 dark:text-blue-500'
  },
  {
    id: 'appearance',
    label: 'Appearance',
    icon: Palette,
    description: 'Theme & display',
    color: 'text-pink-600 dark:text-pink-500'
  },
  {
    id: 'language',
    label: 'Language & Region',
    icon: Globe,
    description: 'Localization',
    color: 'text-cyan-600 dark:text-cyan-500'
  },
  {
    id: 'privacy',
    label: 'Privacy',
    icon: Shield,
    description: 'Data security',
    color: 'text-slate-600 dark:text-slate-500'
  }
];

export function SettingsModal() {
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('profile');
  const [hasChanges, setHasChanges] = useState(false);
  const [savedSections, setSavedSections] = useState<string[]>([]);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [settings, setSettings] = useState({
    // Farm Profile
    farmName: '',
    farmerName: '',
    farmSize: '',
    location: '',
    primaryCrops: '',
    experience: '5',

    // API Keys
    openaiKey: '',
    googleApiKey: '',

    // Notifications
    emailNotifications: true,
    weatherAlerts: true,
    pestAlerts: true,
    marketUpdates: false,

    // Appearance
    theme: 'system',
    fontSize: 'medium',
    compactMode: false,
    showAnimations: true,

    // Language
    language: 'en',
    region: 'US',
    units: 'metric',
    timezone: 'auto',

    // Privacy
    shareAnalytics: true,
    dataCollection: true,
    locationAccess: false,
    cameraAccess: false,

    // Farm Settings
    irrigationType: 'drip',
    soilType: 'loamy',
    climateZone: 'temperate',
    growingSeason: 'spring-fall',
  });

  useEffect(() => {
    // Load settings from localStorage
    const savedSettings = localStorage.getItem('farmerChatSettings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }

    // Fetch user profile when modal opens
    if (open) {
      fetch('/api/user/profile')
        .then(res => res.json())
        .then(data => {
          if (data.profile) {
            setUserProfile(data.profile);
            // Update settings with user profile data
            setSettings(prev => ({
              ...prev,
              farmerName: data.profile.name || prev.farmerName,
              location: data.profile.location ? JSON.stringify(data.profile.location) : prev.location
            }));
          }
        })
        .catch(err => console.error('Failed to fetch profile:', err));
    }
  }, [open]);

  const handleSave = () => {
    localStorage.setItem('farmerChatSettings', JSON.stringify(settings));
    setSavedSections([...savedSections, activeSection]);
    setHasChanges(false);
    setTimeout(() => {
      setSavedSections(prev => prev.filter(s => s !== activeSection));
    }, 2000);
  };

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="gap-2 w-full justify-start hover:bg-green-50 hover:border-green-200 dark:hover:bg-green-900/20 dark:hover:border-green-800 transition-colors"
        >
          <Settings className="h-4 w-4 text-green-600 dark:text-green-500" />
          Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="w-full max-w-4xl h-[85vh] max-h-[700px] p-0 flex flex-col">
        <VisuallyHidden>
          <DialogTitle>Settings</DialogTitle>
        </VisuallyHidden>
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar - hidden on mobile */}
          <div className="hidden md:block w-64 flex-shrink-0 border-r bg-gradient-to-b from-muted/30 to-background">
            <div className="p-5 border-b">
              <div className="flex items-center gap-3 mb-1">
                <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg">
                  <Leaf className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h2 className="font-semibold text-lg">Settings</h2>
                  <p className="text-xs text-muted-foreground">Configure FarmerChat</p>
                </div>
              </div>
            </div>
            <ScrollArea className="h-[calc(100%-80px)] scrollbar-thin">
              <nav className="p-3 space-y-1">
                {settingsSections.map((section) => {
                  const Icon = section.icon;
                  const isActive = activeSection === section.id;
                  const isSaved = savedSections.includes(section.id);
                  return (
                    <Button
                      key={section.id}
                      variant="ghost"
                      className={cn(
                        "w-full justify-start gap-3 h-auto py-3 px-3 transition-all",
                        isActive && "bg-accent shadow-sm"
                      )}
                      onClick={() => setActiveSection(section.id)}
                    >
                      <div className={cn("p-2 rounded-lg bg-background/80", isActive && "shadow-sm")}>
                        <Icon className={cn("h-4 w-4", section.color)} />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{section.label}</span>
                          {isSaved && (
                            <Badge variant="outline" className="h-4 px-1 gap-0.5 bg-green-50 border-green-200 text-green-700 dark:bg-green-900/30 dark:border-green-800 dark:text-green-400">
                              <Check className="h-3 w-3" />
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{section.description}</p>
                      </div>
                      {isActive && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                    </Button>
                  );
                })}
              </nav>
            </ScrollArea>
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Mobile section selector */}
            <div className="md:hidden border-b p-4">
              <Select value={activeSection} onValueChange={setActiveSection}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {settingsSections.map((section) => (
                    <SelectItem key={section.id} value={section.id}>
                      <div className="flex items-center gap-2">
                        <section.icon className={cn("h-4 w-4", section.color)} />
                        <span>{section.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ScrollArea className="flex-1 max-h-[calc(100vh-280px)] scrollbar-thin">
              <div className="p-4 md:p-6 pb-24">
                {activeSection === 'profile' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-2xl font-semibold mb-2">Farm Profile</h3>
                      <p className="text-sm text-muted-foreground">Manage your farm information and personal details</p>
                    </div>

                    {userProfile && (
                      <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-4 border border-green-200 dark:border-green-800">
                        <div className="flex items-center gap-4">
                          {userProfile.image && (
                            <img
                              src={userProfile.image}
                              alt={userProfile.name}
                              className="w-16 h-16 rounded-full border-2 border-white dark:border-gray-800 shadow-md"
                            />
                          )}
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg">{userProfile.name}</h4>
                            <p className="text-sm text-muted-foreground">{userProfile.email}</p>
                            <div className="flex gap-2 mt-1">
                              <Badge variant="secondary" className="text-xs">
                                {userProfile.domain}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {userProfile.language.toUpperCase()} • {userProfile.timezone}
                              </Badge>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-muted-foreground">Member since</p>
                            <p className="text-sm font-medium">
                              {new Date(userProfile.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        {userProfile.stats && (
                          <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-green-200 dark:border-green-800">
                            <div className="flex items-center gap-2">
                              <BarChart3 className="h-4 w-4 text-green-600 dark:text-green-500" />
                              <span className="text-sm">{userProfile.stats.conversationCount} Conversations</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Database className="h-4 w-4 text-green-600 dark:text-green-500" />
                              <span className="text-sm">{userProfile.stats.uploadCount} Uploads</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid gap-6">
                      <div className="bg-card border rounded-xl p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <User className="h-5 w-5 text-green-600 dark:text-green-500" />
                          <h4 className="font-medium">Personal Information</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="farmerName">Your Name</Label>
                            <Input
                              id="farmerName"
                              value={settings.farmerName}
                              onChange={(e) => handleSettingChange('farmerName', e.target.value)}
                              placeholder="John Smith"
                              className="focus-visible:ring-green-500"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="experience">Years of Experience</Label>
                            <Select
                              value={settings.experience}
                              onValueChange={(value) => handleSettingChange('experience', value)}
                            >
                              <SelectTrigger className="focus-visible:ring-green-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="1">Less than 1 year</SelectItem>
                                <SelectItem value="3">1-3 years</SelectItem>
                                <SelectItem value="5">3-5 years</SelectItem>
                                <SelectItem value="10">5-10 years</SelectItem>
                                <SelectItem value="20">10+ years</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>

                      <div className="bg-card border rounded-xl p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <Sprout className="h-5 w-5 text-green-600 dark:text-green-500" />
                          <h4 className="font-medium">Farm Details</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="farmName">Farm Name</Label>
                            <Input
                              id="farmName"
                              value={settings.farmName}
                              onChange={(e) => handleSettingChange('farmName', e.target.value)}
                              placeholder="Green Acres Farm"
                              className="focus-visible:ring-green-500"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="farmSize">Farm Size (acres)</Label>
                            <Input
                              id="farmSize"
                              value={settings.farmSize}
                              onChange={(e) => handleSettingChange('farmSize', e.target.value)}
                              placeholder="100"
                              type="number"
                              className="focus-visible:ring-green-500"
                            />
                          </div>
                          <div className="col-span-2 space-y-2">
                            <Label htmlFor="location">Location</Label>
                            <Input
                              id="location"
                              value={settings.location}
                              onChange={(e) => handleSettingChange('location', e.target.value)}
                              placeholder="Iowa, USA"
                              className="focus-visible:ring-green-500"
                            />
                          </div>
                          <div className="col-span-2 space-y-2">
                            <Label htmlFor="primaryCrops">Primary Crops</Label>
                            <Textarea
                              id="primaryCrops"
                              value={settings.primaryCrops}
                              onChange={(e) => handleSettingChange('primaryCrops', e.target.value)}
                              placeholder="Corn, Soybeans, Wheat"
                              rows={3}
                              className="focus-visible:ring-green-500 resize-none"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'farm' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-2xl font-semibold mb-2">Farm Settings</h3>
                      <p className="text-sm text-muted-foreground">Configure your farm's environmental and operational preferences</p>
                    </div>

                    <div className="grid gap-6">
                      <div className="bg-card border rounded-xl p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <Droplets className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                          <h4 className="font-medium">Water Management</h4>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="irrigationType">Irrigation System</Label>
                          <Select
                            value={settings.irrigationType}
                            onValueChange={(value) => handleSettingChange('irrigationType', value)}
                          >
                            <SelectTrigger className="focus-visible:ring-orange-500">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="drip">Drip Irrigation</SelectItem>
                              <SelectItem value="sprinkler">Sprinkler System</SelectItem>
                              <SelectItem value="flood">Flood Irrigation</SelectItem>
                              <SelectItem value="manual">Manual Watering</SelectItem>
                              <SelectItem value="pivot">Center Pivot</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="bg-card border rounded-xl p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <MapPin className="h-5 w-5 text-orange-600 dark:text-orange-500" />
                          <h4 className="font-medium">Environmental Conditions</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="soilType">Soil Type</Label>
                            <Select
                              value={settings.soilType}
                              onValueChange={(value) => handleSettingChange('soilType', value)}
                            >
                              <SelectTrigger className="focus-visible:ring-orange-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="clay">Clay</SelectItem>
                                <SelectItem value="sandy">Sandy</SelectItem>
                                <SelectItem value="loamy">Loamy</SelectItem>
                                <SelectItem value="silt">Silt</SelectItem>
                                <SelectItem value="peaty">Peaty</SelectItem>
                                <SelectItem value="chalky">Chalky</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="climateZone">Climate Zone</Label>
                            <Select
                              value={settings.climateZone}
                              onValueChange={(value) => handleSettingChange('climateZone', value)}
                            >
                              <SelectTrigger className="focus-visible:ring-orange-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="tropical">Tropical</SelectItem>
                                <SelectItem value="temperate">Temperate</SelectItem>
                                <SelectItem value="arid">Arid/Desert</SelectItem>
                                <SelectItem value="mediterranean">Mediterranean</SelectItem>
                                <SelectItem value="continental">Continental</SelectItem>
                                <SelectItem value="polar">Polar/Mountain</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>

                      <div className="bg-card border rounded-xl p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <Sun className="h-5 w-5 text-yellow-600 dark:text-yellow-500" />
                          <h4 className="font-medium">Growing Season</h4>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="growingSeason">Primary Growing Season</Label>
                          <Select
                            value={settings.growingSeason}
                            onValueChange={(value) => handleSettingChange('growingSeason', value)}
                          >
                            <SelectTrigger className="focus-visible:ring-orange-500">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="spring-fall">Spring to Fall</SelectItem>
                              <SelectItem value="year-round">Year Round</SelectItem>
                              <SelectItem value="summer">Summer Only</SelectItem>
                              <SelectItem value="winter">Winter Crops</SelectItem>
                              <SelectItem value="double-crop">Double Cropping</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'notifications' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-2xl font-semibold mb-2">Notifications</h3>
                      <p className="text-sm text-muted-foreground">Manage your alert and notification preferences</p>
                    </div>

                    <div className="grid gap-4">
                      <div className="bg-card border rounded-xl p-6">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                                <Bell className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                              </div>
                              <div>
                                <Label htmlFor="emailNotifications" className="text-base cursor-pointer">Email Notifications</Label>
                                <p className="text-sm text-muted-foreground">Receive important updates via email</p>
                              </div>
                            </div>
                            <Switch
                              id="emailNotifications"
                              checked={settings.emailNotifications}
                              onCheckedChange={(checked) => handleSettingChange('emailNotifications', checked)}
                              className="data-[state=checked]:bg-green-600"
                            />
                          </div>

                          <Separator />

                          <div className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
                                <CloudRain className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                              </div>
                              <div>
                                <Label htmlFor="weatherAlerts" className="text-base cursor-pointer">Weather Alerts</Label>
                                <p className="text-sm text-muted-foreground">Severe weather and climate notifications</p>
                              </div>
                            </div>
                            <Switch
                              id="weatherAlerts"
                              checked={settings.weatherAlerts}
                              onCheckedChange={(checked) => handleSettingChange('weatherAlerts', checked)}
                              className="data-[state=checked]:bg-green-600"
                            />
                          </div>

                          <Separator />

                          <div className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30">
                                <Bug className="h-4 w-4 text-red-600 dark:text-red-400" />
                              </div>
                              <div>
                                <Label htmlFor="pestAlerts" className="text-base cursor-pointer">Pest & Disease Alerts</Label>
                                <p className="text-sm text-muted-foreground">Warnings about pests and diseases in your area</p>
                              </div>
                            </div>
                            <Switch
                              id="pestAlerts"
                              checked={settings.pestAlerts}
                              onCheckedChange={(checked) => handleSettingChange('pestAlerts', checked)}
                              className="data-[state=checked]:bg-green-600"
                            />
                          </div>

                          <Separator />

                          <div className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                                <TrendingUp className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                              </div>
                              <div>
                                <Label htmlFor="marketUpdates" className="text-base cursor-pointer">Market Updates</Label>
                                <p className="text-sm text-muted-foreground">Price trends and market analysis</p>
                              </div>
                            </div>
                            <Switch
                              id="marketUpdates"
                              checked={settings.marketUpdates}
                              onCheckedChange={(checked) => handleSettingChange('marketUpdates', checked)}
                              className="data-[state=checked]:bg-green-600"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'appearance' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-2xl font-semibold mb-2">Appearance</h3>
                      <p className="text-sm text-muted-foreground">Customize the look and feel of FarmerChat</p>
                    </div>

                    <div className="grid gap-6">
                      <div className="bg-card border rounded-xl p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <Palette className="h-5 w-5 text-pink-600 dark:text-pink-500" />
                          <h4 className="font-medium">Display Settings</h4>
                        </div>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="theme">Theme</Label>
                            <Select
                              value={settings.theme}
                              onValueChange={(value) => handleSettingChange('theme', value)}
                            >
                              <SelectTrigger className="focus-visible:ring-pink-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="light">Light</SelectItem>
                                <SelectItem value="dark">Dark</SelectItem>
                                <SelectItem value="system">System</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="fontSize">Font Size</Label>
                            <Select
                              value={settings.fontSize}
                              onValueChange={(value) => handleSettingChange('fontSize', value)}
                            >
                              <SelectTrigger className="focus-visible:ring-pink-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="small">Small</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="large">Large</SelectItem>
                                <SelectItem value="extra-large">Extra Large</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <Separator />

                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <Label htmlFor="compactMode" className="cursor-pointer">Compact Mode</Label>
                                <p className="text-sm text-muted-foreground">Reduce spacing in the interface</p>
                              </div>
                              <Switch
                                id="compactMode"
                                checked={settings.compactMode}
                                onCheckedChange={(checked) => handleSettingChange('compactMode', checked)}
                                className="data-[state=checked]:bg-pink-600"
                              />
                            </div>

                            <div className="flex items-center justify-between">
                              <div>
                                <Label htmlFor="showAnimations" className="cursor-pointer">Show Animations</Label>
                                <p className="text-sm text-muted-foreground">Enable smooth transitions and effects</p>
                              </div>
                              <Switch
                                id="showAnimations"
                                checked={settings.showAnimations}
                                onCheckedChange={(checked) => handleSettingChange('showAnimations', checked)}
                                className="data-[state=checked]:bg-pink-600"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'language' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-2xl font-semibold mb-2">Language & Region</h3>
                      <p className="text-sm text-muted-foreground">Set your preferred language and regional formats</p>
                    </div>

                    <div className="grid gap-6">
                      <div className="bg-card border rounded-xl p-6">
                        <div className="flex items-center gap-2 mb-4">
                          <Globe className="h-5 w-5 text-cyan-600 dark:text-cyan-500" />
                          <h4 className="font-medium">Localization</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="language">Language</Label>
                            <Select
                              value={settings.language}
                              onValueChange={(value) => handleSettingChange('language', value)}
                            >
                              <SelectTrigger className="focus-visible:ring-cyan-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="en">English</SelectItem>
                                <SelectItem value="es">Español</SelectItem>
                                <SelectItem value="fr">Français</SelectItem>
                                <SelectItem value="de">Deutsch</SelectItem>
                                <SelectItem value="pt">Português</SelectItem>
                                <SelectItem value="zh">中文</SelectItem>
                                <SelectItem value="hi">हिन्दी</SelectItem>
                                <SelectItem value="ar">العربية</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="region">Region</Label>
                            <Select
                              value={settings.region}
                              onValueChange={(value) => handleSettingChange('region', value)}
                            >
                              <SelectTrigger className="focus-visible:ring-cyan-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="US">United States</SelectItem>
                                <SelectItem value="UK">United Kingdom</SelectItem>
                                <SelectItem value="EU">European Union</SelectItem>
                                <SelectItem value="IN">India</SelectItem>
                                <SelectItem value="CN">China</SelectItem>
                                <SelectItem value="AU">Australia</SelectItem>
                                <SelectItem value="BR">Brazil</SelectItem>
                                <SelectItem value="CA">Canada</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="units">Unit System</Label>
                            <Select
                              value={settings.units}
                              onValueChange={(value) => handleSettingChange('units', value)}
                            >
                              <SelectTrigger className="focus-visible:ring-cyan-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="metric">Metric (kg, km, °C)</SelectItem>
                                <SelectItem value="imperial">Imperial (lb, mi, °F)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="timezone">Timezone</Label>
                            <Select
                              value={settings.timezone}
                              onValueChange={(value) => handleSettingChange('timezone', value)}
                            >
                              <SelectTrigger className="focus-visible:ring-cyan-500">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="auto">Auto-detect</SelectItem>
                                <SelectItem value="UTC">UTC</SelectItem>
                                <SelectItem value="EST">Eastern (EST)</SelectItem>
                                <SelectItem value="CST">Central (CST)</SelectItem>
                                <SelectItem value="MST">Mountain (MST)</SelectItem>
                                <SelectItem value="PST">Pacific (PST)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeSection === 'privacy' && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-2xl font-semibold mb-2">Privacy & Security</h3>
                      <p className="text-sm text-muted-foreground">Control how your data is collected and used</p>
                    </div>

                    <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                      <div className="flex gap-3">
                        <Shield className="h-5 w-5 text-blue-600 dark:text-blue-500 mt-0.5" />
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-blue-900 dark:text-blue-200">Your privacy matters</p>
                          <p className="text-xs text-blue-700 dark:text-blue-400">We never sell your data and use encryption to protect your information.</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4">
                      <div className="bg-card border rounded-xl p-6">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900/30">
                                <BarChart3 className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                              </div>
                              <div>
                                <Label htmlFor="shareAnalytics" className="text-base cursor-pointer">Share Analytics</Label>
                                <p className="text-sm text-muted-foreground">Help improve FarmerChat with anonymous usage data</p>
                              </div>
                            </div>
                            <Switch
                              id="shareAnalytics"
                              checked={settings.shareAnalytics}
                              onCheckedChange={(checked) => handleSettingChange('shareAnalytics', checked)}
                              className="data-[state=checked]:bg-slate-600"
                            />
                          </div>

                          <Separator />

                          <div className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900/30">
                                <Database className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                              </div>
                              <div>
                                <Label htmlFor="dataCollection" className="text-base cursor-pointer">Data Collection</Label>
                                <p className="text-sm text-muted-foreground">Allow collection of farm data for personalized insights</p>
                              </div>
                            </div>
                            <Switch
                              id="dataCollection"
                              checked={settings.dataCollection}
                              onCheckedChange={(checked) => handleSettingChange('dataCollection', checked)}
                              className="data-[state=checked]:bg-slate-600"
                            />
                          </div>

                          <Separator />

                          <div className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900/30">
                                <MapPin className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                              </div>
                              <div>
                                <Label htmlFor="locationAccess" className="text-base cursor-pointer">Location Access</Label>
                                <p className="text-sm text-muted-foreground">Use your location for accurate weather and regional data</p>
                              </div>
                            </div>
                            <Switch
                              id="locationAccess"
                              checked={settings.locationAccess}
                              onCheckedChange={(checked) => handleSettingChange('locationAccess', checked)}
                              className="data-[state=checked]:bg-slate-600"
                            />
                          </div>

                          <Separator />

                          <div className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900/30">
                                <Camera className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                              </div>
                              <div>
                                <Label htmlFor="cameraAccess" className="text-base cursor-pointer">Camera Access</Label>
                                <p className="text-sm text-muted-foreground">Allow camera for crop disease diagnosis</p>
                              </div>
                            </div>
                            <Switch
                              id="cameraAccess"
                              checked={settings.cameraAccess}
                              onCheckedChange={(checked) => handleSettingChange('cameraAccess', checked)}
                              className="data-[state=checked]:bg-slate-600"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Footer with Actions */}
            <div className="border-t bg-muted/30 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {hasChanges && (
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                      Unsaved changes
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setOpen(false);
                      setHasChanges(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={!hasChanges}
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                  >
                    Save Changes
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}