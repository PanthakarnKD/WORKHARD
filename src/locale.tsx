import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

const messages = {
  en: {
    workspace: 'Workspace',
    dashboard: 'Dashboard',
    tasks: 'Tasks',
    projects: 'Projects',
    members: 'Members',
    notifications: 'Notifications',
    navigation: 'Workspace navigation',
    openNavigation: 'Open navigation',
    closeNavigation: 'Close navigation',
    language: 'Language',
    loading: 'Loading workspace…',
    notFound: 'Page not found',
    returnHome: 'Return to dashboard',
    overview: 'Your workspace at a glance',
    intro: 'A calmer place to organize work, projects, and your team.',
    setup: 'Workspace setup',
    setupText: 'Connect your Firebase project to enable workspace data.',
    explore: 'Explore your workspace',
    tasksText: 'Organize and track team tasks.',
    projectsText: 'Keep related work together.',
    membersText: 'Manage your team workspace.',
    notificationsText: 'Stay up to date with workspace activity.',
    errorTitle: 'Something went wrong',
    errorText: 'Reload the page to try again.',
    reload: 'Reload page',
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
    resizeSidebar: 'Resize sidebar',
    teamOnline: 'Team online',
    showTeam: 'Show team panel',
    hideTeam: 'Hide team panel',
    presenceUnavailable: 'Presence unavailable',
    presenceText: 'Connect your workspace to see who is online.',
    rooms: 'Work rooms',
    friends: 'Friends',
    profile: 'Profile',
    editProfile: 'Edit profile',
    nickname: 'Nickname',
    setNickname: 'Set a nickname',
    friendCount: 'Friends',
    onlineFriends: 'Friends online',
    localNotice:
      'Saved on this device only. Shared accounts and live presence are not connected.',
    storageWarning:
      'Device storage is unavailable. Changes may be lost when you close this page.',
    createRoom: 'Create room',
    roomName: 'Room name',
    roomDescription: 'Description',
    roomEmpty: 'No work rooms yet',
    roomHelp: 'Create a room to organize your workspace.',
    addFriend: 'Add friend',
    friendId: 'Friend ID',
    friendEmpty: 'No friends added yet',
    friendHelp: 'Save a friend’s WORKHARD ID and choose a local nickname.',
    renameFriend: 'Change nickname',
    removeFriend: 'Remove friend',
    removeConfirm: 'Remove this friend from your list?',
    save: 'Save',
    cancel: 'Cancel',
    invalidFriend: 'This ID is already in your list or is your own ID.',
    invalidId: 'Enter a valid WORKHARD ID.',
    database: 'Database',
    firebaseTitle: 'Firebase connection',
    firebaseIntro: 'Configure Firestore using your Firebase web app settings.',
    configMissing: 'Configuration is incomplete',
    configReady: 'Configuration is ready to test',
    testConnection: 'Test connection',
    testingConnection: 'Testing connection…',
    connectionSuccess: 'Firestore responded successfully.',
    connectionDenied:
      'Firestore denied the read. Contact your project administrator.',
    connectionFailed:
      'Could not reach Firestore. Check the project settings and network, then retry.',
    firebaseSteps:
      'Copy .env.example to .env.local, fill in your web app values, then restart the development server. See FIREBASE_SETUP.md for details.',
    localDataNote:
      'Room, profile and friend data remain on this device until cloud synchronization is implemented.',
    copyId: 'Copy ID',
    copied: 'ID copied',
    copyFailed: 'Could not copy the ID.',
    required: 'Please enter a value.',
  },
  th: {
    workspace: 'พื้นที่ทำงาน',
    dashboard: 'แดชบอร์ด',
    tasks: 'งาน',
    projects: 'โครงการ',
    members: 'สมาชิก',
    notifications: 'การแจ้งเตือน',
    navigation: 'เมนูพื้นที่ทำงาน',
    openNavigation: 'เปิดเมนู',
    closeNavigation: 'ปิดเมนู',
    language: 'ภาษา',
    loading: 'กำลังโหลดพื้นที่ทำงาน…',
    notFound: 'ไม่พบหน้านี้',
    returnHome: 'กลับไปแดชบอร์ด',
    overview: 'ภาพรวมพื้นที่ทำงาน',
    intro: 'จัดการงาน โครงการ และทีมได้ในพื้นที่เดียว',
    setup: 'ตั้งค่าพื้นที่ทำงาน',
    setupText: 'เชื่อมต่อโครงการ Firebase เพื่อใช้งานข้อมูลพื้นที่ทำงาน',
    explore: 'สำรวจพื้นที่ทำงาน',
    tasksText: 'จัดระเบียบและติดตามงานของทีม',
    projectsText: 'รวมงานที่เกี่ยวข้องไว้ด้วยกัน',
    membersText: 'จัดการสมาชิกในทีม',
    notificationsText: 'ติดตามกิจกรรมในพื้นที่ทำงาน',
    errorTitle: 'เกิดข้อผิดพลาด',
    errorText: 'ลองโหลดหน้าใหม่อีกครั้ง',
    reload: 'โหลดหน้าใหม่',
    collapseSidebar: 'ย่อแถบเมนู',
    expandSidebar: 'ขยายแถบเมนู',
    resizeSidebar: 'ปรับความกว้างแถบเมนู',
    teamOnline: 'ทีมออนไลน์',
    showTeam: 'แสดงแถบทีม',
    hideTeam: 'ซ่อนแถบทีม',
    presenceUnavailable: 'ยังไม่ทราบสถานะออนไลน์',
    presenceText: 'เชื่อมต่อพื้นที่ทำงานเพื่อดูว่าใครออนไลน์อยู่',
    rooms: 'ห้องทำงาน',
    friends: 'เพื่อน',
    profile: 'โปรไฟล์',
    editProfile: 'แก้ไขโปรไฟล์',
    nickname: 'ชื่อเล่น',
    setNickname: 'ตั้งชื่อเล่น',
    friendCount: 'เพื่อนทั้งหมด',
    onlineFriends: 'เพื่อนออนไลน์',
    localNotice: 'บันทึกบนอุปกรณ์นี้เท่านั้น ยังไม่เชื่อมบัญชีร่วมและสถานะออนไลน์จริง',
    storageWarning: 'ไม่สามารถบันทึกบนอุปกรณ์ได้ ข้อมูลอาจหายเมื่อปิดหน้า',
    createRoom: 'สร้างห้อง',
    roomName: 'ชื่อห้อง',
    roomDescription: 'คำอธิบาย',
    roomEmpty: 'ยังไม่มีห้องทำงาน',
    roomHelp: 'สร้างห้องเพื่อจัดกลุ่มพื้นที่ทำงาน',
    addFriend: 'เพิ่มเพื่อน',
    friendId: 'ID เพื่อน',
    friendEmpty: 'ยังไม่มีเพื่อนในรายชื่อ',
    friendHelp: 'บันทึก ID WORKHARD ของเพื่อนและตั้งชื่อเล่นในเครื่องนี้',
    renameFriend: 'เปลี่ยนชื่อเล่นเพื่อน',
    removeFriend: 'ลบเพื่อน',
    removeConfirm: 'ลบเพื่อนคนนี้ออกจากรายชื่อหรือไม่',
    save: 'บันทึก',
    cancel: 'ยกเลิก',
    invalidFriend: 'ID นี้อยู่ในรายชื่อแล้วหรือเป็น ID ของคุณเอง',
    invalidId: 'กรุณากรอก ID WORKHARD ให้ถูกต้อง',
    database: 'ฐานข้อมูล',
    firebaseTitle: 'การเชื่อมต่อ Firebase',
    firebaseIntro: 'ตั้งค่า Firestore ด้วยข้อมูลเว็บแอป Firebase ของคุณ',
    configMissing: 'ข้อมูลตั้งค่ายังไม่ครบ',
    configReady: 'ข้อมูลพร้อมทดสอบ',
    testConnection: 'ทดสอบการเชื่อมต่อ',
    testingConnection: 'กำลังทดสอบ…',
    connectionSuccess: 'Firestore ตอบกลับสำเร็จ',
    connectionDenied: 'Firestore ไม่อนุญาตให้อ่านข้อมูล กรุณาติดต่อผู้ดูแลโครงการ',
    connectionFailed:
      'เชื่อมต่อ Firestore ไม่สำเร็จ ตรวจสอบการตั้งค่าโครงการและเครือข่ายแล้วลองอีกครั้ง',
    firebaseSteps:
      'คัดลอก .env.example เป็น .env.local ใส่ค่าเว็บแอป แล้วเริ่มเซิร์ฟเวอร์ใหม่ ดูรายละเอียดใน FIREBASE_SETUP.md',
    localDataNote: 'ข้อมูลห้อง โปรไฟล์ และเพื่อนยังอยู่บนอุปกรณ์นี้จนกว่าจะพัฒนาการซิงก์กับคลาวด์',
    copyId: 'คัดลอก ID',
    copied: 'คัดลอก ID แล้ว',
    copyFailed: 'คัดลอก ID ไม่สำเร็จ',
    required: 'กรุณากรอกข้อมูล',
  },
} as const

export type Locale = keyof typeof messages
export type MessageKey = keyof typeof messages.en
type LocaleContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: MessageKey) => string
}
const LocaleContext = createContext<LocaleContextValue | null>(null)

function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem('workhard-language')
    if (saved === 'th' || saved === 'en') return saved
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  return navigator.language.toLowerCase().startsWith('th') ? 'th' : 'en'
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(initialLocale)
  useEffect(() => {
    document.documentElement.lang = locale
    try {
      localStorage.setItem('workhard-language', locale)
    } catch {
      /* Storage is optional. */
    }
  }, [locale])
  return (
    <LocaleContext.Provider
      value={{ locale, setLocale, t: (key) => messages[locale][key] }}
    >
      {children}
    </LocaleContext.Provider>
  )
}

export function useLocale() {
  const context = useContext(LocaleContext)
  if (!context) throw new Error('LocaleProvider is required')
  return context
}
