/**
 * English message catalog. Every user-facing string lives here; each other
 * language file must define exactly the same keys (enforced by
 * lib/i18n.test.ts and by the Record<MessageKey, string> type).
 *
 * Formula names (Epley, Brzycki, ...) and the unit labels kg/lb stay in
 * English in every language, so they are not catalog entries. Number
 * formatting is unchanged across languages: weights keep a period for
 * decimals. Placeholders use {name} and are filled by t().
 */
export const en = {
  // Tabs and screen titles
  tabBarbell: "Barbell",
  tabPR: "PR",
  tabInventory: "Inventory",

  // Common
  cancel: "Cancel",
  ok: "OK",
  add: "Add",
  create: "Create",
  delete: "Delete",
  name: "Name",
  weight: "Weight",
  weightPlaceholder: "Weight ({unit})",
  settings: "Settings",
  back: "Back",
  returnToPreviousScreen: "Return to the previous screen",
  notSet: "not set",
  selected: "Selected",
  notSelected: "Not selected",
  invalidWeight: "Invalid weight",
  invalidName: "Invalid name",
  enterNumberGreaterThanZero: "Please enter a number greater than zero.",
  enterValidNumber: "Please enter a valid number.",
  enterWeightAtLeast: "Please enter a weight of at least {min}.",
  enterValidWeightGreaterThanZero: "Please enter a valid weight greater than 0.",
  enterPresetName: "Please enter a name for the preset.",

  // Barbell screen
  targetWeight: "Target Weight",
  enterNumberUpToMax: "Please enter a number greater than zero and no more than {max}.",
  noPlatesNeeded: "Your target weight requires no plates. Change your target weight below.",
  decreaseWeightBy: "Decrease weight by {amount} {unit}",
  reducesTargetWeight: "Reduces the target weight",
  tapToEnterTargetWeight: "Tap to enter target weight",
  increaseWeightBy: "Increase weight by {amount} {unit}",
  increasesTargetWeight: "Increases the target weight",
  plates: "Plates",
  clear: "Clear",
  addPlate: "Add plate",
  openUnusedPlates: "Open the list of available unused plates",
  clearPlates: "Clear plates",
  removeAllPlates: "Remove all plates from the barbell",
  addPlateWeight: "Add {weight} {unit} plate",
  addsOnePlatePerSide: "Adds one {weight} {unit} plate per side",
  remaining: "{quantity} remaining",
  noPlatesLeft: "No plates left in your inventory",
  onePair: "1 pair",
  pairs: "{count} pairs",

  // Calculator errors (moved out of lib/calculator.ts)
  errorExceedsMax: "Target exceeds the maximum supported weight of {max}",
  errorBelowBarWeight: "Target must be at least the bar weight ({barWeight})",
  errorCannotReach: "Cannot reach {target} — {shortBy} short. Closest: {closest}",

  // PR screen
  estimated1RM: "Estimated 1RM",
  weightLifted: "Weight Lifted",
  repsPerformed: "Reps Performed",
  liftWeightInput: "Lift weight input",
  tapToEnterWeight: "Tap to enter weight",
  decreaseReps: "Decrease reps",
  increaseReps: "Increase reps",
  enterWeightYouLifted: "Enter the weight you lifted",

  // Inventory screen
  platesWord: "plates",
  plateWord: "plate",
  platesCountOne: "1 plate",
  platesCount: "{count} plates",
  removePlate: "Remove {weight} {unit} plate",
  decreasePlateCount: "Decrease {weight} {unit} plate count",
  increasePlateCount: "Increase {weight} {unit} plate count",
  unavailableOnDefaultPreset: "Unavailable on the Default preset",
  removesPlateDenomination: "Removes this plate denomination from the inventory",
  decreasesPlateCountBy2: "Decreases plate count by 2",
  increasesPlateCountBy2: "Increases plate count by 2",
  deletePreset: "Delete preset",
  deletesCurrentPreset: "Deletes the current inventory preset",
  unavailableOnDefaultPresetCreate:
    "Unavailable on the Default preset. Create a new preset to edit plates.",
  addNewPlateDenomination: "Add a new plate denomination to the inventory",
  noPlates: "No plates",
  createPresetToCustomize: "Create a new preset to customize plates",
  tapPlusToAddPlates: "Tap + to add plate denominations",
  footnoteDefaultPreset:
    "This preset can’t be edited. Create a new preset to customize your plates.",
  footnoteCustomPreset:
    "Set how many plates you have access to. The calculator uses this to find the best combination.",
  deletePresetTitle: "Delete preset?",
  deletePresetMessage:
    "“{name}” will be permanently deleted. The default preset will be selected.",
  inventoryPresets: "Inventory presets",
  createNewPreset: "Create New Preset…",
  newPresetName: "New preset name",
  addAPlate: "Add a Plate",
  presetDefault: "Default",
  presetCustom: "Custom",
  inventoryPreset: "{name}, Inventory preset",
  showsPresetOptions: "Shows preset options",

  // Settings
  barWeight: "Bar weight",
  tapToSetBarWeight: "Tap to set bar weight",
  unit: "Unit",
  appearance: "Appearance",
  appearanceSystem: "System",
  appearanceDark: "Dark",
  appearanceLight: "Light",
  plateColors: "Plate colors",
  style: "Style",
  color: "Color",
  plateColorRainbow: "Rainbow",
  plateColorGradient: "Gradient",
  plateColorSolid: "Solid",
  plateColorIPF: "IPF",
  colorRed: "Red",
  colorOrange: "Orange",
  colorYellow: "Yellow",
  colorGreen: "Green",
  colorSkyBlue: "Sky Blue",
  colorBlue: "Blue",
  colorPurple: "Purple",
  colorPink: "Pink",
  colorGray: "Gray",
  colorWhite: "White",
  estimator1RM: "1RM estimator",
  algorithms1RM: "1RM Algorithms",
  selectedCountOne: "1 selected",
  selectedCount: "{count} selected",
  algorithmsFooter:
    "Select which formulas to include when calculating your one-rep max. The selected algorithms get averaged to produce the estimation.",
  algorithmName: "{name} algorithm",
  rateApp: "Rate “The Barbell Calculator”",
  opensRatingPrompt: "Opens the App Store rating prompt",
  reviewUnavailable: "Review unavailable",
  reviewUnavailableOnDevice: "App Store reviews are not available on this device.",
  reviewUnavailableNow: "App Store reviews are not available right now.",
  settingsAvailableOnIOS: "Settings is available on iOS.",

  // Error screen and not-found screen
  somethingWentWrong: "Something went wrong",
  reloadAppToContinue: "Please reload the app to continue.",
  tryAgain: "Try Again",
  errorDetails: "Error Details",
  viewErrorDetails: "View error details",
  closeErrorDetails: "Close error details",
  errorLabel: "Error",
  stackTrace: "Stack Trace",
  oops: "Oops!",
  screenDoesNotExist: "This screen doesn't exist.",
  goToHomeScreen: "Go to home screen!",

  // Dev menu (long-press About)
  about: "About",
  version: "Version: {version}",
  lastUpdated: "Last updated: {date}",
  unavailable: "Unavailable",
  unknown: "Unknown",
} as const;

export type MessageKey = keyof typeof en;
