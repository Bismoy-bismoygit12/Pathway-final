'use client';

/**
 * Pathway icon set. Every screen imports its icons from here, so the whole
 * product shares one look: Phosphor duotone for meaning-carrying icons and
 * a bold cut for small structural glyphs (arrows, carets, close).
 * To restyle the product's icons, change the weights in this one file.
 */
import React from 'react';
import {
  Anchor as PhAnchor,
  ArrowCounterClockwise as PhArrowCounterClockwise,
  ArrowDown as PhArrowDown,
  ArrowLeft as PhArrowLeft,
  ArrowRight as PhArrowRight,
  ArrowSquareOut as PhArrowSquareOut,
  ArrowUp as PhArrowUp,
  ArrowUpRight as PhArrowUpRight,
  ArrowsClockwise as PhArrowsClockwise,
  Bell as PhBell,
  BookOpen as PhBookOpen,
  BookmarkSimple as PhBookmarkSimple,
  Books as PhBooks,
  Brain as PhBrain,
  Buildings as PhBuildings,
  CalendarBlank as PhCalendarBlank,
  CalendarDots as PhCalendarDots,
  Camera as PhCamera,
  CaretDown as PhCaretDown,
  CaretLeft as PhCaretLeft,
  CaretRight as PhCaretRight,
  CaretUp as PhCaretUp,
  CaretUpDown as PhCaretUpDown,
  ChartBar as PhChartBar,
  ChatCircle as PhChatCircle,
  ChatCircleDots as PhChatCircleDots,
  Check as PhCheck,
  CheckCircle as PhCheckCircle,
  Checks as PhChecks,
  Circle as PhCircle,
  CircleNotch as PhCircleNotch,
  ClipboardText as PhClipboardText,
  Clock as PhClock,
  CloudRain as PhCloudRain,
  CloudSun as PhCloudSun,
  Copy as PhCopy,
  CreditCard as PhCreditCard,
  DownloadSimple as PhDownloadSimple,
  Drop as PhDrop,
  Ear as PhEar,
  Envelope as PhEnvelope,
  EnvelopeOpen as PhEnvelopeOpen,
  EnvelopeSimple as PhEnvelopeSimple,
  Eye as PhEye,
  EyeSlash as PhEyeSlash,
  FileText as PhFileText,
  Flag as PhFlag,
  Flame as PhFlame,
  Flask as PhFlask,
  FloppyDisk as PhFloppyDisk,
  Funnel as PhFunnel,
  GearSix as PhGearSix,
  Globe as PhGlobe,
  GlobeHemisphereEast as PhGlobeHemisphereEast,
  Hand as PhHand,
  HandHeart as PhHandHeart,
  Headphones as PhHeadphones,
  Heart as PhHeart,
  Image as PhImage,
  Info as PhInfo,
  Key as PhKey,
  Lifebuoy as PhLifebuoy,
  Lightbulb as PhLightbulb,
  List as PhList,
  ListChecks as PhListChecks,
  Lock as PhLock,
  MagnifyingGlass as PhMagnifyingGlass,
  MapPin as PhMapPin,
  Medal as PhMedal,
  Microphone as PhMicrophone,
  Moon as PhMoon,
  NotePencil as PhNotePencil,
  PaperPlaneTilt as PhPaperPlaneTilt,
  Pause as PhPause,
  PauseCircle as PhPauseCircle,
  PencilSimpleLine as PhPencilSimpleLine,
  Phone as PhPhone,
  PhoneCall as PhPhoneCall,
  Play as PhPlay,
  PlayCircle as PhPlayCircle,
  PlugsConnected as PhPlugsConnected,
  Plus as PhPlus,
  Printer as PhPrinter,
  Prohibit as PhProhibit,
  Question as PhQuestion,
  Quotes as PhQuotes,
  Robot as PhRobot,
  Scroll as PhScroll,
  ShareNetwork as PhShareNetwork,
  Shield as PhShield,
  ShieldCheck as PhShieldCheck,
  ShieldWarning as PhShieldWarning,
  SignOut as PhSignOut,
  Smiley as PhSmiley,
  Sparkle as PhSparkle,
  SpeakerHigh as PhSpeakerHigh,
  SquaresFour as PhSquaresFour,
  Star as PhStar,
  Stethoscope as PhStethoscope,
  Sun as PhSun,
  SunHorizon as PhSunHorizon,
  Ticket as PhTicket,
  Trash as PhTrash,
  Tray as PhTray,
  TrendUp as PhTrendUp,
  Trophy as PhTrophy,
  UploadSimple as PhUploadSimple,
  User as PhUser,
  Users as PhUsers,
  VideoCamera as PhVideoCamera,
  Wallet as PhWallet,
  Warning as PhWarning,
  WarningCircle as PhWarningCircle,
  WifiHigh as PhWifiHigh,
  WifiSlash as PhWifiSlash,
  Wind as PhWind,
  X as PhX,
  XCircle as PhXCircle,
  type Icon as PhosphorIcon,
  type IconWeight,
} from '@phosphor-icons/react';

export interface IconProps extends Omit<React.SVGAttributes<SVGSVGElement>, 'ref'> {
  size?: number | string;
  weight?: IconWeight;
  /** Accepted for compatibility with older call sites; Phosphor uses weight instead. */
  strokeWidth?: number | string;
}

export type AppIcon = React.ForwardRefExoticComponent<IconProps & React.RefAttributes<SVGSVGElement>>;
export type LucideIcon = AppIcon;

function make(Base: PhosphorIcon, defaultWeight: IconWeight, name: string): AppIcon {
  const Wrapped = React.forwardRef<SVGSVGElement, IconProps>(function Wrapped(
    { weight, strokeWidth: _strokeWidth, 'aria-hidden': ariaHidden, ...rest },
    ref
  ) {
    const labelled = rest['aria-label'] || rest['aria-labelledby'];
    return (
      <Base
        ref={ref}
        weight={weight || defaultWeight}
        aria-hidden={ariaHidden ?? (labelled ? undefined : true)}
        {...(rest as object)}
      />
    );
  });
  Wrapped.displayName = name;
  return Wrapped;
}

export const AlertCircle = make(PhWarningCircle, 'duotone', 'AlertCircle');
export const AlertTriangle = make(PhWarning, 'duotone', 'AlertTriangle');
export const Anchor = make(PhAnchor, 'duotone', 'Anchor');
export const ArrowDown = make(PhArrowDown, 'bold', 'ArrowDown');
export const ArrowLeft = make(PhArrowLeft, 'bold', 'ArrowLeft');
export const ArrowRight = make(PhArrowRight, 'bold', 'ArrowRight');
export const ArrowUp = make(PhArrowUp, 'bold', 'ArrowUp');
export const ArrowUpRight = make(PhArrowUpRight, 'bold', 'ArrowUpRight');
export const Award = make(PhMedal, 'duotone', 'Award');
export const Ban = make(PhProhibit, 'duotone', 'Ban');
export const BarChart3 = make(PhChartBar, 'duotone', 'BarChart3');
export const Bell = make(PhBell, 'duotone', 'Bell');
export const BookOpen = make(PhBookOpen, 'duotone', 'BookOpen');
export const Bookmark = make(PhBookmarkSimple, 'duotone', 'Bookmark');
export const Bot = make(PhRobot, 'duotone', 'Bot');
export const Brain = make(PhBrain, 'duotone', 'Brain');
export const Building2 = make(PhBuildings, 'duotone', 'Building2');
export const Calendar = make(PhCalendarBlank, 'duotone', 'Calendar');
export const CalendarDays = make(PhCalendarDots, 'duotone', 'CalendarDays');
export const Camera = make(PhCamera, 'duotone', 'Camera');
export const Check = make(PhCheck, 'bold', 'Check');
export const CheckCheck = make(PhChecks, 'bold', 'CheckCheck');
export const CheckCircle2 = make(PhCheckCircle, 'duotone', 'CheckCircle2');
export const ChevronDown = make(PhCaretDown, 'bold', 'ChevronDown');
export const ChevronLeft = make(PhCaretLeft, 'bold', 'ChevronLeft');
export const ChevronRight = make(PhCaretRight, 'bold', 'ChevronRight');
export const ChevronUp = make(PhCaretUp, 'bold', 'ChevronUp');
export const ChevronsUpDown = make(PhCaretUpDown, 'bold', 'ChevronsUpDown');
export const Circle = make(PhCircle, 'duotone', 'Circle');
export const ClipboardList = make(PhClipboardText, 'duotone', 'ClipboardList');
export const Clock = make(PhClock, 'duotone', 'Clock');
export const CloudRain = make(PhCloudRain, 'duotone', 'CloudRain');
export const CloudSun = make(PhCloudSun, 'duotone', 'CloudSun');
export const Copy = make(PhCopy, 'duotone', 'Copy');
export const CreditCard = make(PhCreditCard, 'duotone', 'CreditCard');
export const Download = make(PhDownloadSimple, 'duotone', 'Download');
export const Droplets = make(PhDrop, 'duotone', 'Droplets');
export const Ear = make(PhEar, 'duotone', 'Ear');
export const ExternalLink = make(PhArrowSquareOut, 'duotone', 'ExternalLink');
export const Eye = make(PhEye, 'duotone', 'Eye');
export const EyeOff = make(PhEyeSlash, 'duotone', 'EyeOff');
export const FileEdit = make(PhNotePencil, 'duotone', 'FileEdit');
export const FileText = make(PhFileText, 'duotone', 'FileText');
export const Filter = make(PhFunnel, 'duotone', 'Filter');
export const Flag = make(PhFlag, 'duotone', 'Flag');
export const Flame = make(PhFlame, 'duotone', 'Flame');
export const FlaskConical = make(PhFlask, 'duotone', 'FlaskConical');
export const Globe = make(PhGlobe, 'duotone', 'Globe');
export const Globe2 = make(PhGlobeHemisphereEast, 'duotone', 'Globe2');
export const Hand = make(PhHand, 'duotone', 'Hand');
export const Headphones = make(PhHeadphones, 'duotone', 'Headphones');
export const Heart = make(PhHeart, 'duotone', 'Heart');
export const HeartHandshake = make(PhHandHeart, 'duotone', 'HeartHandshake');
export const HelpCircle = make(PhQuestion, 'duotone', 'HelpCircle');
export const Image = make(PhImage, 'duotone', 'Image');
export const Inbox = make(PhTray, 'duotone', 'Inbox');
export const Info = make(PhInfo, 'duotone', 'Info');
export const KeyRound = make(PhKey, 'duotone', 'KeyRound');
export const LayoutDashboard = make(PhSquaresFour, 'duotone', 'LayoutDashboard');
export const Library = make(PhBooks, 'duotone', 'Library');
export const LifeBuoy = make(PhLifebuoy, 'duotone', 'LifeBuoy');
export const Lightbulb = make(PhLightbulb, 'duotone', 'Lightbulb');
export const ListChecks = make(PhListChecks, 'duotone', 'ListChecks');
export const Loader2 = make(PhCircleNotch, 'bold', 'Loader2');
export const Lock = make(PhLock, 'duotone', 'Lock');
export const LogOut = make(PhSignOut, 'duotone', 'LogOut');
export const Mail = make(PhEnvelope, 'duotone', 'Mail');
export const MailCheck = make(PhEnvelopeSimple, 'duotone', 'MailCheck');
export const MailOpen = make(PhEnvelopeOpen, 'duotone', 'MailOpen');
export const MapPin = make(PhMapPin, 'duotone', 'MapPin');
export const Menu = make(PhList, 'bold', 'Menu');
export const MessageSquare = make(PhChatCircle, 'duotone', 'MessageSquare');
export const MessageSquareHeart = make(PhChatCircleDots, 'duotone', 'MessageSquareHeart');
export const Mic = make(PhMicrophone, 'duotone', 'Mic');
export const Moon = make(PhMoon, 'duotone', 'Moon');
export const Pause = make(PhPause, 'duotone', 'Pause');
export const PauseCircle = make(PhPauseCircle, 'duotone', 'PauseCircle');
export const PenLine = make(PhPencilSimpleLine, 'duotone', 'PenLine');
export const Phone = make(PhPhone, 'duotone', 'Phone');
export const PhoneCall = make(PhPhoneCall, 'duotone', 'PhoneCall');
export const Play = make(PhPlay, 'duotone', 'Play');
export const PlayCircle = make(PhPlayCircle, 'duotone', 'PlayCircle');
export const PlugZap = make(PhPlugsConnected, 'duotone', 'PlugZap');
export const Plus = make(PhPlus, 'bold', 'Plus');
export const Printer = make(PhPrinter, 'duotone', 'Printer');
export const Quote = make(PhQuotes, 'duotone', 'Quote');
export const RefreshCw = make(PhArrowsClockwise, 'bold', 'RefreshCw');
export const RotateCcw = make(PhArrowCounterClockwise, 'bold', 'RotateCcw');
export const Save = make(PhFloppyDisk, 'duotone', 'Save');
export const ScrollText = make(PhScroll, 'duotone', 'ScrollText');
export const Search = make(PhMagnifyingGlass, 'duotone', 'Search');
export const Send = make(PhPaperPlaneTilt, 'duotone', 'Send');
export const Settings = make(PhGearSix, 'duotone', 'Settings');
export const Share2 = make(PhShareNetwork, 'duotone', 'Share2');
export const Shield = make(PhShield, 'duotone', 'Shield');
export const ShieldAlert = make(PhShieldWarning, 'duotone', 'ShieldAlert');
export const ShieldCheck = make(PhShieldCheck, 'duotone', 'ShieldCheck');
export const Smile = make(PhSmiley, 'duotone', 'Smile');
export const Sparkles = make(PhSparkle, 'duotone', 'Sparkles');
export const Star = make(PhStar, 'duotone', 'Star');
export const Stethoscope = make(PhStethoscope, 'duotone', 'Stethoscope');
export const Sun = make(PhSun, 'duotone', 'Sun');
export const Sunset = make(PhSunHorizon, 'duotone', 'Sunset');
export const Ticket = make(PhTicket, 'duotone', 'Ticket');
export const Trash2 = make(PhTrash, 'duotone', 'Trash2');
export const TrendingUp = make(PhTrendUp, 'bold', 'TrendingUp');
export const Trophy = make(PhTrophy, 'duotone', 'Trophy');
export const Upload = make(PhUploadSimple, 'duotone', 'Upload');
export const User = make(PhUser, 'duotone', 'User');
export const Users = make(PhUsers, 'duotone', 'Users');
export const Video = make(PhVideoCamera, 'duotone', 'Video');
export const Volume2 = make(PhSpeakerHigh, 'duotone', 'Volume2');
export const Wallet = make(PhWallet, 'duotone', 'Wallet');
export const Wifi = make(PhWifiHigh, 'bold', 'Wifi');
export const WifiOff = make(PhWifiSlash, 'bold', 'WifiOff');
export const Wind = make(PhWind, 'duotone', 'Wind');
export const X = make(PhX, 'bold', 'X');
export const XCircle = make(PhXCircle, 'duotone', 'XCircle');
