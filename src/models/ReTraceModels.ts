export type UserRole = 'normal_user' | 'administrator';

export type ItemCategory =
  | 'Identification cards'
  | 'Wallets'
  | 'Electronic devices'
  | 'School supplies'
  | 'Bags'
  | 'Keys'
  | 'Accessories'
  | 'Other items';

export const ITEM_CATEGORIES: readonly ItemCategory[] = [
  'Identification cards',
  'Wallets',
  'Electronic devices',
  'School supplies',
  'Bags',
  'Keys',
  'Accessories',
  'Other items',
] as const;

export const CICS_LOCATIONS: readonly string[] = [
  'CICS Computer Lab 1 (Room 301)',
  'CICS Computer Lab 2 (Room 302)',
  'CICS Lecture Hall 304',
  'CICS Faculty & Dean Office',
  'CICS Student Lounge',
  'CICS Multimedia Room',
  'JPLPC-Malvar Main Library',
  'Campus Covered Court / Gymnasium',
  'University Canteen & Gazebo',
  'Main Gate Security Post',
] as const;

export const CICS_PROGRAMS: readonly string[] = [
  'BS Information Technology',
  'BS Computer Science',
  'BS Information Systems',
  'Associate in Computer Technology',
] as const;

export const YEAR_LEVELS: readonly string[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
] as const;

export type ItemType = 'lost' | 'found';

export type ItemStatus =
  | 'Pending Review'
  | 'Published'
  | 'Matched'
  | 'Under Claim'
  | 'Ready for Pickup'
  | 'Recovered'
  | 'Rejected'
  | 'Archived';

export type ReportStatus =
  | 'Pending Review'
  | 'Approved'
  | 'Rejected'
  | 'Cancelled'
  | 'Archived';

export type ClaimStatus =
  | 'Pending'
  | 'Under Verification'
  | 'Approved'
  | 'Rejected'
  | 'Ready for Pickup'
  | 'Recovered';

export type NotificationType =
  | 'report_update'
  | 'possible_match'
  | 'claim_update'
  | 'pickup_ready'
  | 'item_recovered';

export interface SerializedUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  srCode?: string;
  program?: string;
  yearLevel?: string;
  department?: string;
  officeLocation?: string;
  title?: string;
}

export interface SerializedItem {
  id: string;
  referenceNumber: string;
  itemType: ItemType;
  title: string;
  category: ItemCategory;
  description: string;
  location: string;
  dateOccurred: string;
  timeOccurred: string;
  imageUrl: string;
  status: ItemStatus;
  reportedByUserId: string;
  reportedByName: string;
  createdAt: string;
  updatedAt: string;
  storageLocation?: string;
  lastKnownLocation?: string;
  turnoverLocation?: string;
  matchedItemId?: string;
  confidentialNotes?: string;
}

export interface SerializedReport {
  id: string;
  itemId: string;
  itemReferenceNumber: string;
  itemType: ItemType;
  itemName: string;
  category: ItemCategory;
  reporterId: string;
  reporterName: string;
  reporterSrCode?: string;
  status: ReportStatus;
  adminRemarks: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface SerializedClaim {
  id: string;
  itemId: string;
  itemReferenceNumber: string;
  itemName: string;
  itemImageUrl: string;
  claimantId: string;
  claimantName: string;
  claimantSrCode: string;
  claimantEmail: string;
  proofOfOwnership: string;
  identifyingDetails: string;
  supportingDocUrl?: string;
  explanation: string;
  status: ClaimStatus;
  verificationRemarks: string;
  pickupInstructions: string;
  submittedAt: string;
  updatedAt: string;
}

export interface SerializedNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedItemId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface SerializedRecoveryRecord {
  id: string;
  itemId: string;
  itemReferenceNumber: string;
  itemName: string;
  category: ItemCategory;
  claimId: string;
  recoveredByUserId: string;
  recoveredByName: string;
  recoveredBySrCode: string;
  releasedByAdminId: string;
  releasedByAdminName: string;
  pickupLocation: string;
  recoveredAt: string;
  handoverNotes?: string;
  idVerified?: boolean;
}

export interface SerializedActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: 'Report' | 'Item' | 'Claim' | 'User' | 'System';
  targetId: string;
  details: string;
  timestamp: string;
}

/**
 * Abstract base class representing a ReTrace system user.
 * Demonstrates Abstraction and Encapsulation.
 */
export abstract class User {
  protected _id: string;
  protected _fullName: string;
  protected _email: string;
  protected _role: UserRole;
  protected _isActive: boolean;
  protected _createdAt: string;

  constructor(params: {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
    isActive: boolean;
    createdAt: string;
  }) {
    this._id = params.id;
    this._fullName = params.fullName;
    this._email = params.email;
    this._role = params.role;
    this._isActive = params.isActive;
    this._createdAt = params.createdAt;
  }

  get id(): string {
    return this._id;
  }
  get fullName(): string {
    return this._fullName;
  }
  set fullName(value: string) {
    if (!value.trim()) {
      throw new Error('Full name cannot be empty.');
    }
    this._fullName = value.trim();
  }
  get email(): string {
    return this._email;
  }
  get role(): UserRole {
    return this._role;
  }
  get isActive(): boolean {
    return this._isActive;
  }
  set isActive(value: boolean) {
    this._isActive = value;
  }
  get createdAt(): string {
    return this._createdAt;
  }

  abstract getDashboardRoute(): string;
  abstract getDisplaySummary(): string;
  abstract canAccessAdminPanel(): boolean;
  abstract toJSON(): SerializedUser;
}

/**
 * NormalUser represents students / community members in the CICS Department.
 * Demonstrates Inheritance and Polymorphism.
 */
export class NormalUser extends User {
  private _srCode: string;
  private _program: string;
  private _yearLevel: string;

  constructor(params: {
    id: string;
    fullName: string;
    email: string;
    isActive: boolean;
    createdAt: string;
    srCode: string;
    program: string;
    yearLevel: string;
  }) {
    super({
      id: params.id,
      fullName: params.fullName,
      email: params.email,
      role: 'normal_user',
      isActive: params.isActive,
      createdAt: params.createdAt,
    });
    this._srCode = params.srCode;
    this._program = params.program;
    this._yearLevel = params.yearLevel;
  }

  get srCode(): string {
    return this._srCode;
  }
  get program(): string {
    return this._program;
  }
  set program(value: string) {
    this._program = value;
  }
  get yearLevel(): string {
    return this._yearLevel;
  }
  set yearLevel(value: string) {
    this._yearLevel = value;
  }

  override getDashboardRoute(): string {
    return '/user/dashboard';
  }

  override getDisplaySummary(): string {
    return `${this._fullName} (${this._srCode}) · ${this._program}, ${this._yearLevel}`;
  }

  override canAccessAdminPanel(): boolean {
    return false;
  }

  override toJSON(): SerializedUser {
    return {
      id: this._id,
      fullName: this._fullName,
      email: this._email,
      role: this._role,
      isActive: this._isActive,
      createdAt: this._createdAt,
      srCode: this._srCode,
      program: this._program,
      yearLevel: this._yearLevel,
    };
  }
}

/**
 * Administrator represents pre-authorized CICS Lost & Found Officers.
 * Demonstrates Inheritance and Polymorphism.
 */
export class Administrator extends User {
  private _department: string;
  private _officeLocation: string;
  private _title: string;

  constructor(params: {
    id: string;
    fullName: string;
    email: string;
    isActive: boolean;
    createdAt: string;
    department?: string;
    officeLocation?: string;
    title?: string;
  }) {
    super({
      id: params.id,
      fullName: params.fullName,
      email: params.email,
      role: 'administrator',
      isActive: params.isActive,
      createdAt: params.createdAt,
    });
    this._department = params.department || 'CICS Department';
    this._officeLocation =
      params.officeLocation || 'CICS Faculty & Student Services Desk, JPLPC-Malvar';
    this._title = params.title || 'CICS Resource Recovery Officer';
  }

  get department(): string {
    return this._department;
  }
  get officeLocation(): string {
    return this._officeLocation;
  }
  get title(): string {
    return this._title;
  }

  override getDashboardRoute(): string {
    return '/admin/dashboard';
  }

  override getDisplaySummary(): string {
    return `${this._fullName} · ${this._title} (${this._department})`;
  }

  override canAccessAdminPanel(): boolean {
    return true;
  }

  override toJSON(): SerializedUser {
    return {
      id: this._id,
      fullName: this._fullName,
      email: this._email,
      role: this._role,
      isActive: this._isActive,
      createdAt: this._createdAt,
      department: this._department,
      officeLocation: this._officeLocation,
      title: this._title,
    };
  }
}

/**
 * Abstract base class for reported Lost and Found items.
 */
export abstract class Item {
  protected _id: string;
  protected _referenceNumber: string;
  protected _title: string;
  protected _category: ItemCategory;
  protected _description: string;
  protected _location: string;
  protected _dateOccurred: string;
  protected _timeOccurred: string;
  protected _imageUrl: string;
  protected _status: ItemStatus;
  protected _reportedByUserId: string;
  protected _reportedByName: string;
  protected _createdAt: string;
  protected _updatedAt: string;
  protected _storageLocation?: string;
  protected _matchedItemId?: string;
  protected _confidentialNotes?: string;

  constructor(params: SerializedItem) {
    this._id = params.id;
    this._referenceNumber = params.referenceNumber;
    this._title = params.title;
    this._category = params.category;
    this._description = params.description;
    this._location = params.location;
    this._dateOccurred = params.dateOccurred;
    this._timeOccurred = params.timeOccurred;
    this._imageUrl = params.imageUrl;
    this._status = params.status;
    this._reportedByUserId = params.reportedByUserId;
    this._reportedByName = params.reportedByName;
    this._createdAt = params.createdAt;
    this._updatedAt = params.updatedAt;
    this._storageLocation = params.storageLocation;
    this._matchedItemId = params.matchedItemId;
    this._confidentialNotes = params.confidentialNotes;
  }

  get id(): string {
    return this._id;
  }
  get referenceNumber(): string {
    return this._referenceNumber;
  }
  get title(): string {
    return this._title;
  }
  get category(): ItemCategory {
    return this._category;
  }
  get description(): string {
    return this._description;
  }
  get location(): string {
    return this._location;
  }
  get dateOccurred(): string {
    return this._dateOccurred;
  }
  get timeOccurred(): string {
    return this._timeOccurred;
  }
  get imageUrl(): string {
    return this._imageUrl;
  }
  get status(): ItemStatus {
    return this._status;
  }
  set status(value: ItemStatus) {
    this._status = value;
    this._updatedAt = new Date().toISOString();
  }
  get reportedByUserId(): string {
    return this._reportedByUserId;
  }
  get reportedByName(): string {
    return this._reportedByName;
  }
  get storageLocation(): string | undefined {
    return this._storageLocation;
  }
  get matchedItemId(): string | undefined {
    return this._matchedItemId;
  }

  abstract getItemType(): ItemType;
  abstract isEligibleForClaim(): boolean;
  abstract toPublicJSON(): SerializedItem;
}

export class LostItem extends Item {
  private _lastKnownLocation: string;

  constructor(params: SerializedItem) {
    super(params);
    this._lastKnownLocation = params.lastKnownLocation || params.location;
  }

  get lastKnownLocation(): string {
    return this._lastKnownLocation;
  }

  override getItemType(): ItemType {
    return 'lost';
  }

  override isEligibleForClaim(): boolean {
    return false;
  }

  override toPublicJSON(): SerializedItem {
    return {
      id: this._id,
      referenceNumber: this._referenceNumber,
      itemType: 'lost',
      title: this._title,
      category: this._category,
      description: this._description,
      location: this._location,
      dateOccurred: this._dateOccurred,
      timeOccurred: this._timeOccurred,
      imageUrl: this._imageUrl,
      status: this._status,
      reportedByUserId: this._reportedByUserId,
      reportedByName: this._reportedByName,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
      lastKnownLocation: this._lastKnownLocation,
      matchedItemId: this._matchedItemId,
    };
  }
}

export class FoundItem extends Item {
  private _turnoverLocation: string;

  constructor(params: SerializedItem) {
    super(params);
    this._turnoverLocation = params.turnoverLocation || 'CICS Faculty Office Desk';
  }

  get turnoverLocation(): string {
    return this._turnoverLocation;
  }

  override getItemType(): ItemType {
    return 'found';
  }

  override isEligibleForClaim(): boolean {
    return (
      this._status === 'Published' ||
      this._status === 'Matched' ||
      this._status === 'Under Claim'
    );
  }

  override toPublicJSON(): SerializedItem {
    return {
      id: this._id,
      referenceNumber: this._referenceNumber,
      itemType: 'found',
      title: this._title,
      category: this._category,
      description: this._description,
      location: this._location,
      dateOccurred: this._dateOccurred,
      timeOccurred: this._timeOccurred,
      imageUrl: this._imageUrl,
      status: this._status,
      reportedByUserId: this._reportedByUserId,
      reportedByName: this._reportedByName,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
      turnoverLocation: this._turnoverLocation,
      storageLocation: this._storageLocation,
      matchedItemId: this._matchedItemId,
    };
  }
}

export class Report {
  public readonly data: SerializedReport;

  constructor(data: SerializedReport) {
    this.data = data;
  }

  canBeEditedByUser(userId: string): boolean {
    return this.data.reporterId === userId && this.data.status === 'Pending Review';
  }

  canBeCancelledByUser(userId: string): boolean {
    return (
      this.data.reporterId === userId &&
      (this.data.status === 'Pending Review' || this.data.status === 'Approved')
    );
  }
}

export class Claim {
  public readonly data: SerializedClaim;

  constructor(data: SerializedClaim) {
    this.data = data;
  }

  isActive(): boolean {
    return (
      this.data.status === 'Pending' ||
      this.data.status === 'Under Verification' ||
      this.data.status === 'Approved' ||
      this.data.status === 'Ready for Pickup'
    );
  }
}

export class Notification {
  public readonly data: SerializedNotification;

  constructor(data: SerializedNotification) {
    this.data = data;
  }
}

export class RecoveryRecord {
  public readonly data: SerializedRecoveryRecord;

  constructor(data: SerializedRecoveryRecord) {
    this.data = data;
  }
}

export class ActivityLog {
  public readonly data: SerializedActivityLog;

  constructor(data: SerializedActivityLog) {
    this.data = data;
  }
}

/**
 * Polymorphic Factory for instantiating concrete OOP entities from persisted JSON records.
 */
export class ModelFactory {
  static hydrateUser(raw: SerializedUser): User {
    if (raw.role === 'administrator') {
      return new Administrator({
        id: raw.id,
        fullName: raw.fullName,
        email: raw.email,
        isActive: raw.isActive,
        createdAt: raw.createdAt,
        department: raw.department,
        officeLocation: raw.officeLocation,
        title: raw.title,
      });
    }
    return new NormalUser({
      id: raw.id,
      fullName: raw.fullName,
      email: raw.email,
      isActive: raw.isActive,
      createdAt: raw.createdAt,
      srCode: raw.srCode || '00-00000',
      program: raw.program || 'BS Information Technology',
      yearLevel: raw.yearLevel || '1st Year',
    });
  }

  static hydrateItem(raw: SerializedItem): Item {
    if (raw.itemType === 'found') {
      return new FoundItem(raw);
    }
    return new LostItem(raw);
  }
}
