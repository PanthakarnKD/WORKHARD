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
      'Fill in your Firebase web app values in .env.local, then restart the development server. See FIREBASE_SETUP.md for details.',
    localDataNote:
      'Room, profile and friend data remain on this device until cloud synchronization is implemented.',
    copyId: 'Copy ID',
    copied: 'ID copied',
    copyFailed: 'Could not copy the ID.',
    required: 'Please enter a value.',
    login: 'Log in',
    register: 'Register',
    email: 'Email',
    password: 'Password',
    welcomeTitle: 'Welcome to WORKHARD',
    welcomeIntro: 'Your team workspace for organizing rooms and people.',
    accountUnavailable:
      'Online account login and registration are not connected yet. Use the app test to explore the workspace.',
    testApp: 'Test app',
    choosePlan: 'Choose a test membership',
    demoNotice: 'Test mode uses data on this device only.',
    memberPlan: 'Member',
    goldPlan: 'Gold Member',
    planRooms: 'rooms',
    planPeople: 'people per room',
    detailedDashboard: 'Detailed dashboard',
    enterDemo: 'Enter test workspace',
    exitDemo: 'Back to login',
    roomLimit: 'Room limit reached for this test membership.',
    managePeople: 'Manage room members',
    roomPeople: 'People in room',
    roomCapacity: 'Room capacity reached.',
    plan: 'Membership',
    roomTotal: 'Work rooms',
    friendTotal: 'Saved friends',
    peopleTotal: 'Room memberships',
    roomBreakdown: 'Room breakdown',
    chooseAvatar: 'Choose an avatar',
    uploadPhoto: 'Upload a personal photo',
    photoNote:
      'Saving a photo uploads it to Firebase Storage and stores its download link on this device.',
    photoError:
      'Photo upload failed. Check Firebase Storage access and try again.',
    imageError: 'Choose a JPEG, PNG or WebP image under 5 MB.',
    cat: 'Cat',
    bunny: 'Bunny',
    bear: 'Bear',
    fox: 'Fox',
    panda: 'Panda',
    dog: 'Dog',
    demoAdmin: 'Admin preview',
    demoDataNote:
      'Synthetic demo records only. This preview does not manage real accounts.',
    searchMembers: 'Search members',
    expires: 'Expires',
    noDemoData: 'No demo records found.',
    loadDemoError: 'Could not read demo records from Firestore.',
    refresh: 'Refresh',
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
      'ใส่ค่าเว็บแอป Firebase ใน .env.local แล้วเริ่มเซิร์ฟเวอร์ใหม่ ดูรายละเอียดใน FIREBASE_SETUP.md',
    localDataNote: 'ข้อมูลห้อง โปรไฟล์ และเพื่อนยังอยู่บนอุปกรณ์นี้จนกว่าจะพัฒนาการซิงก์กับคลาวด์',
    copyId: 'คัดลอก ID',
    copied: 'คัดลอก ID แล้ว',
    copyFailed: 'คัดลอก ID ไม่สำเร็จ',
    required: 'กรุณากรอกข้อมูล',
    login: 'เข้าสู่ระบบ',
    register: 'ลงทะเบียน',
    email: 'อีเมล',
    password: 'รหัสผ่าน',
    welcomeTitle: 'ยินดีต้อนรับสู่ WORKHARD',
    welcomeIntro: 'พื้นที่จัดการห้องทำงานและทีมของคุณ',
    accountUnavailable: 'ระบบบัญชีออนไลน์ยังไม่เชื่อมต่อ ใช้ปุ่มทดสอบแอปเพื่อสำรวจพื้นที่ทำงาน',
    testApp: 'ทดสอบแอป',
    choosePlan: 'เลือกระดับสมาชิกทดสอบ',
    demoNotice: 'โหมดทดสอบใช้ข้อมูลบนอุปกรณ์นี้เท่านั้น',
    memberPlan: 'Member',
    goldPlan: 'Gold Member',
    planRooms: 'ห้อง',
    planPeople: 'คนต่อห้อง',
    detailedDashboard: 'แดชบอร์ดแบบละเอียด',
    enterDemo: 'เข้าโหมดทดสอบ',
    exitDemo: 'กลับหน้าเข้าสู่ระบบ',
    roomLimit: 'สร้างห้องครบตามจำนวนของสมาชิกระดับนี้แล้ว',
    managePeople: 'จัดการคนในห้อง',
    roomPeople: 'จำนวนคนในห้อง',
    roomCapacity: 'จำนวนคนเกินความจุของห้อง',
    plan: 'ระดับสมาชิก',
    roomTotal: 'ห้องทำงาน',
    friendTotal: 'เพื่อนที่บันทึก',
    peopleTotal: 'สมาชิกในห้องรวม',
    roomBreakdown: 'รายละเอียดแต่ละห้อง',
    chooseAvatar: 'เลือกรูปโปรไฟล์',
    uploadPhoto: 'อัปโหลดรูปส่วนตัว',
    photoNote:
      'เมื่อบันทึก รูปจะถูกอัปโหลดไป Firebase Storage และเก็บลิงก์ดาวน์โหลดบนอุปกรณ์นี้',
    photoError:
      'อัปโหลดรูปไม่สำเร็จ กรุณาตรวจสอบการเข้าถึง Firebase Storage แล้วลองใหม่',
    imageError: 'เลือกรูป JPEG, PNG หรือ WebP ขนาดไม่เกิน 5 MB',
    cat: 'แมว',
    bunny: 'กระต่าย',
    bear: 'หมี',
    fox: 'จิ้งจอก',
    panda: 'แพนด้า',
    dog: 'สุนัข',
    demoAdmin: 'ตัวอย่างแอดมิน',
    demoDataNote: 'แสดงเฉพาะข้อมูลจำลอง ยังไม่จัดการบัญชีจริง',
    searchMembers: 'ค้นหาสมาชิก',
    expires: 'หมดอายุ',
    noDemoData: 'ไม่พบข้อมูลตัวอย่าง',
    loadDemoError: 'อ่านข้อมูลตัวอย่างจาก Firestore ไม่สำเร็จ',
    refresh: 'โหลดใหม่',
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
