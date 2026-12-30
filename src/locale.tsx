import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

const messages = {
  en: {
    workspace: 'Workspace',
    dashboard: 'Dashboard',
    tasks: 'Tasks',
    personalTasks: 'Personal tasks',
    projectHistory: 'History',
    searchRooms: 'Search rooms',
    noMatchingRooms: 'No rooms match your search.',
    roomProjects: 'Active projects',
    assignedTasks: 'Assigned tasks',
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
    continueGoogle: 'Continue with Google',
    googleUnavailable: 'Google sign-in is not connected yet.',
    signOut: 'Sign out',
    signingIn: 'Please wait…',
    authInvalidCredential: 'Incorrect email or password.',
    authEmailInUse: 'This email is already registered.',
    authWeakPassword: 'Password must be at least 6 characters.',
    authInvalidEmail: 'Please enter a valid email address.',
    authPopupClosed: 'Google sign-in window was closed.',
    authUnauthorizedDomain:
      'This domain is not authorized in Firebase Authentication settings.',
    authTooManyRequests: 'Too many attempts. Please try again later.',
    authGenericError: 'Sign-in failed. Please check your details and try again.',
    authNotConfigured: 'Firebase configuration is incomplete.',
    authSignedInAs: 'Signed in as',
    authRequiredTasks:
      'Sign in with email or Google to save and sync personal tasks in Firestore.',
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
    openRoom: 'Open room',
    editRoom: 'Manage room',
    finishEditing: 'Done managing',
    roomSettings: 'Room settings',
    roomScene: 'Room floor',
    addDesk: 'Add desk',
    dressUp: 'Dress up',
    chooseCharacter: 'Choose your character',
    female: 'Woman',
    male: 'Man',
    continue: 'Continue',
    workStatus: 'Today’s work status',
    selectStatus: 'Select a status',
    motivated: 'Feeling productive',
    working: 'Working',
    personalLeave: 'Personal leave',
    sickLeave: 'Sick leave',
    vacation: 'Vacation',
    statusLocalNote:
      'Status syncs to Firestore when signed in so friends can see it.',
    moveOnFloor: 'Click or tap the floor to move your character',
    workZone: 'Work zone',
    sitAtDesk: 'Sitting at desk',
    drinkingCoffee: 'Drinking coffee',
    santaGift: 'Click Santa for a gift',
    collectGift: 'Collect gift',
    giftCollected: 'Gift collected',
    tops: 'Tops',
    bottoms: 'Pants & skirts',
    hats: 'Hats',
    noHat: 'No hat',
    furnitureShop: 'Furniture shop',
    goldCoins: 'Gold coins',
    buyPlace: 'Buy & place',
    purchaseDone: 'Purchased and placed in the room.',
    insufficientCoins: 'Not enough gold coins.',
    shopNote:
      'Purchases place one item in this room. Removed items are not refunded.',
    furnitureBasic: 'Classic desk',
    furnitureModern: 'Modern desk',
    furnitureStudio: 'Studio desk',
    furnitureExecutive: 'Executive desk',
    furnitureLuxury: 'Luxury desk',
    coffeeTable: 'Coffee table',
    fan: 'Fan',
    flowers: 'Flower pot',
    addDecor: 'Add decoration',
    plant: 'Plant',
    sofa: 'Sofa',
    lamp: 'Lamp',
    rug: 'Rug',
    removeItem: 'Remove item',
    assignDesk: 'Assign desk',
    unassigned: 'Unassigned',
    owner: 'Room owner',
    addTask: 'Add task',
    taskTitle: 'Task title',
    assignee: 'Assignee',
    roomTasks: 'Room tasks',
    roles: 'Positions',
    addRole: 'Add position',
    roleName: 'Position name',
    responsibilities: 'Responsibilities',
    createTasks: 'Create tasks',
    receiveTasks: 'Receive tasks',
    assignRole: 'Position',
    completed: 'Completed',
    roomMissing: 'Room not found',
    roomLocalNote:
      'Room layout and positions are saved on this device. Position responsibilities are labels for this local workspace.',
    moveItem: 'Move item',
    editRole: 'Edit position',
  },
  th: {
    workspace: 'Workspace',
    dashboard: 'Dashboard',
    tasks: 'งาน',
    personalTasks: 'งานส่วนตัว',
    projectHistory: 'ประวัติ',
    searchRooms: 'ค้นหาห้องทำงาน',
    noMatchingRooms: 'ไม่พบห้องที่ตรงกับคำค้น',
    roomProjects: 'Active Projects',
    assignedTasks: 'งานที่ได้รับมอบหมาย',
    projects: 'Projects',
    members: 'Members',
    notifications: 'Notifications',
    navigation: 'เมนูพื้นที่ทำงาน',
    openNavigation: 'เปิดเมนู',
    closeNavigation: 'ปิดเมนู',
    language: 'ภาษา',
    loading: 'กำลังโหลดพื้นที่ทำงาน…',
    notFound: 'ไม่พบหน้านี้',
    returnHome: 'กลับไป Dashboard',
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
    teamOnline: 'Team Online',
    showTeam: 'แสดงแถบทีม',
    hideTeam: 'ซ่อนแถบทีม',
    presenceUnavailable: 'ยังไม่ทราบสถานะออนไลน์',
    presenceText: 'เชื่อมต่อพื้นที่ทำงานเพื่อดูว่าใครออนไลน์อยู่',
    rooms: 'ห้องทำงาน',
    friends: 'เพื่อน',
    profile: 'Profile',
    editProfile: 'แก้ไข Profile',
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
    email: 'Email',
    password: 'Password',
    welcomeTitle: 'ยินดีต้อนรับสู่ WORKHARD',
    welcomeIntro: 'พื้นที่จัดการห้องทำงานและทีมของคุณ',
    accountUnavailable: 'ระบบบัญชีออนไลน์ยังไม่เชื่อมต่อ ใช้ปุ่มทดสอบแอปเพื่อสำรวจพื้นที่ทำงาน',
    continueGoogle: 'ดำเนินการต่อด้วย Google',
    googleUnavailable: 'ยังไม่ได้เชื่อมต่อการเข้าสู่ระบบด้วย Google',
    signOut: 'ออกจากระบบ',
    signingIn: 'กำลังดำเนินการ…',
    authInvalidCredential: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
    authEmailInUse: 'อีเมลนี้ถูกลงทะเบียนไว้แล้ว',
    authWeakPassword: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
    authInvalidEmail: 'กรุณากรอกอีเมลให้ถูกต้อง',
    authPopupClosed: 'ปิดหน้าต่างเข้าสู่ระบบ Google ก่อนเสร็จสิ้น',
    authUnauthorizedDomain:
      'โดเมนนี้ยังไม่ได้เพิ่มใน Authorized domains ของ Firebase Authentication',
    authTooManyRequests: 'ลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่',
    authGenericError: 'เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่',
    authNotConfigured: 'ตั้งค่า Firebase ยังไม่ครบถ้วน',
    authSignedInAs: 'เข้าสู่ระบบด้วย',
    authRequiredTasks:
      'กรุณาเข้าสู่ระบบด้วยอีเมลหรือ Google เพื่อบันทึกและซิงก์งานส่วนตัวใน Firestore',
    testApp: 'ทดสอบแอป',
    choosePlan: 'เลือกระดับสมาชิกทดสอบ',
    demoNotice: 'โหมดทดสอบใช้ข้อมูลบนอุปกรณ์นี้เท่านั้น',
    memberPlan: 'Member',
    goldPlan: 'Gold Member',
    planRooms: 'ห้อง',
    planPeople: 'คนต่อห้อง',
    detailedDashboard: 'Dashboard แบบละเอียด',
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
    openRoom: 'เข้าห้อง',
    editRoom: 'จัดห้อง',
    finishEditing: 'จัดห้องเสร็จแล้ว',
    roomSettings: 'ตั้งค่าห้อง',
    roomScene: 'พื้นที่ห้องทำงาน',
    addDesk: 'เพิ่มโต๊ะ',
    dressUp: 'แต่งตัวละคร',
    chooseCharacter: 'เลือกตัวละคร',
    female: 'ผู้หญิง',
    male: 'ผู้ชาย',
    continue: 'ดำเนินการต่อ',
    workStatus: 'สถานะการทำงานวันนี้',
    selectStatus: 'เลือกสถานะ',
    motivated: 'กำลังขยัน',
    working: 'กำลังทำงาน',
    personalLeave: 'ลากิจ',
    sickLeave: 'ลาป่วย',
    vacation: 'พักร้อน',
    statusLocalNote:
      'เมื่อล็อกอิน สถานะจะซิงก์ขึ้น Firestore เพื่อให้เพื่อนเห็นได้อัตโนมัติ',
    moveOnFloor: 'คลิกหรือจิ้มพื้นเพื่อให้ตัวละครเดินไป',
    workZone: 'Work zone',
    sitAtDesk: 'นั่งที่โต๊ะทำงาน',
    drinkingCoffee: 'กำลังดื่มกาแฟ',
    santaGift: 'คลิกซานต้าเพื่อรับของขวัญ',
    collectGift: 'เก็บของขวัญ',
    giftCollected: 'ได้รับของขวัญ',
    tops: 'เสื้อ',
    bottoms: 'กางเกงและกระโปรง',
    hats: 'หมวก',
    noHat: 'ไม่ใส่หมวก',
    furnitureShop: 'ร้านเฟอร์นิเจอร์',
    goldCoins: 'เหรียญทอง',
    buyPlace: 'ซื้อและวาง',
    purchaseDone: 'ซื้อและวางในห้องแล้ว',
    insufficientCoins: 'เหรียญทองไม่เพียงพอ',
    shopNote: 'ซื้อแล้ววางในห้องนี้ทันที เมื่อนำออกจะไม่ได้รับเหรียญคืน',
    furnitureBasic: 'โต๊ะคลาสสิก',
    furnitureModern: 'โต๊ะโมเดิร์น',
    furnitureStudio: 'โต๊ะสตูดิโอ',
    furnitureExecutive: 'โต๊ะผู้บริหาร',
    furnitureLuxury: 'โต๊ะหรู',
    coffeeTable: 'โต๊ะกาแฟ',
    fan: 'พัดลม',
    flowers: 'กระถางดอกไม้',
    addDecor: 'เพิ่มของตกแต่ง',
    plant: 'ต้นไม้',
    sofa: 'โซฟา',
    lamp: 'โคมไฟ',
    rug: 'พรม',
    removeItem: 'นำออก',
    assignDesk: 'กำหนดคนประจำโต๊ะ',
    unassigned: 'ยังไม่ระบุ',
    owner: 'เจ้าของห้อง',
    addTask: 'เพิ่มงาน',
    taskTitle: 'ชื่องาน',
    assignee: 'ผู้รับงาน',
    roomTasks: 'งานในห้อง',
    roles: 'ตำแหน่ง',
    addRole: 'เพิ่มตำแหน่ง',
    roleName: 'ชื่อตำแหน่ง',
    responsibilities: 'หน้าที่',
    createTasks: 'เพิ่มงาน',
    receiveTasks: 'รับงาน',
    assignRole: 'ตำแหน่ง',
    completed: 'เสร็จแล้ว',
    roomMissing: 'ไม่พบห้องทำงาน',
    roomLocalNote:
      'ผังห้องและตำแหน่งบันทึกในอุปกรณ์นี้ หน้าที่ตำแหน่งเป็นข้อมูลประกอบของห้องในเครื่อง',
    moveItem: 'ย้ายสิ่งของ',
    editRole: 'แก้ไขตำแหน่ง',
  },
} as const

export type Locale = keyof typeof messages
export type MessageKey = keyof typeof messages.en
type LocaleContextValue = {
  locale: Locale
  activeLocale: Locale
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
  const [locale, setLocaleState] = useState<Locale>(initialLocale)
  const [activeLocale, setActiveLocale] = useState<Locale>(locale)
  const swapTimerRef = useRef<number | null>(null)
  const clearTimerRef = useRef<number | null>(null)

  useEffect(() => {
    document.documentElement.lang = locale
    try {
      localStorage.setItem('workhard-language', locale)
    } catch {
      /* Storage is optional. */
    }
  }, [locale])

  const styledNodesRef = useRef<HTMLElement[]>([])

  const clearRandomTiming = useCallback(() => {
    for (const el of styledNodesRef.current) {
      el.removeAttribute('data-lang-reveal')
      el.style.removeProperty('--lang-in-dur')
      el.style.removeProperty('--lang-in-delay')
    }
    styledNodesRef.current = []
  }, [])

  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current)
      if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current)
      clearRandomTiming()
      document.documentElement.classList.remove('locale-fade-out')
    }
  }, [clearRandomTiming])

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === activeLocale && next === locale) return
      setActiveLocale(next)

      // Keep unit tests and prefers-reduced-motion users instant & synchronous
      const prefersReduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (
        import.meta.env.MODE === 'test' ||
        typeof window === 'undefined' ||
        prefersReduced
      ) {
        setLocaleState(next)
        return
      }

      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current)
      if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current)
      clearRandomTiming()

      const root = document.documentElement
      root.classList.add('locale-fade-out')

      swapTimerRef.current = window.setTimeout(() => {
        swapTimerRef.current = null
        setLocaleState(next)
        // Wait 2 animation frames so React commits new text cleanly on mobile Safari/Chrome before revealing
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const containers = document.querySelectorAll<HTMLElement>(
              '.app-shell, .welcome-screen, .legal-page, .modal-card, .mobile-bottom-nav',
            )
            const touched: HTMLElement[] = []
            const seen = new Set<HTMLElement>()
            containers.forEach((container) => {
              const all = container.querySelectorAll<HTMLElement>('*')
              all.forEach((el) => {
                if (
                  seen.has(el) ||
                  el.closest('.language-switch') ||
                  el.closest('svg') ||
                  el.tagName === 'SVG' ||
                  el.tagName === 'SCRIPT' ||
                  el.tagName === 'STYLE' ||
                  el.tagName === 'INPUT' ||
                  el.tagName === 'TEXTAREA' ||
                  el.tagName === 'SELECT'
                ) {
                  return
                }
                // Only animate leaf elements that actually hold visible direct text nodes!
                // Avoids parent-inheritance flattening on mobile Safari & Android Chrome.
                let hasDirectText = false
                for (let i = 0; i < el.childNodes.length; i++) {
                  const node = el.childNodes[i]
                  if (
                    node.nodeType === Node.TEXT_NODE &&
                    node.textContent &&
                    node.textContent.trim().length > 0
                  ) {
                    hasDirectText = true
                    break
                  }
                }
                if (!hasDirectText) return
                seen.add(el)
                // Total reveal time randomly distributed between 2.0s and 3.0s per text element
                const totalSec = 2 + Math.random()
                const delaySec = 0.04 + Math.random() * Math.min(1.1, totalSec * 0.42)
                const durSec = Math.max(1.0, totalSec - delaySec)
                el.style.setProperty('--lang-in-dur', `${durSec.toFixed(2)}s`)
                el.style.setProperty('--lang-in-delay', `${delaySec.toFixed(2)}s`)
                el.setAttribute('data-lang-reveal', '1')
                touched.push(el)
              })
            })
            styledNodesRef.current = touched
            root.classList.remove('locale-fade-out')
          })
        })

        clearTimerRef.current = window.setTimeout(() => {
          clearTimerRef.current = null
          clearRandomTiming()
        }, 3300)
      }, 220)
    },
    [activeLocale, locale, clearRandomTiming],
  )

  const contextValue = useMemo<LocaleContextValue>(
    () => ({
      locale,
      activeLocale,
      setLocale,
      t: (key) => messages[locale][key],
    }),
    [locale, activeLocale, setLocale],
  )

  return (
    <LocaleContext.Provider value={contextValue}>
      {children}
    </LocaleContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLocale() {
  const context = useContext(LocaleContext)
  if (!context) throw new Error('LocaleProvider is required')
  return context
}
