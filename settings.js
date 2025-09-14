const {
    extensionSettings,
} = SillyTavern.getContext();

const extensionName = "chat-list";

const defaultSettings = Object.freeze({
    delMesConfirmRemove: false
});

function getSettings() {
    if (!extensionSettings[extensionName]) {
        extensionSettings[extensionName] = structuredClone(defaultSettings);
    }

    for (const key of Object.keys(defaultSettings)) {
        if (!Object.hasOwn(extensionSettings[extensionName], key)) {
            extensionSettings[extensionName][key] = defaultSettings[key];
        }
    }

    return extensionSettings[extensionName];
}

export const settings = getSettings();
