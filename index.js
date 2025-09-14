const {
    eventSource,
    event_types,
    getCurrentChatId,
    openGroupChat,
    openCharacterChat,
} = SillyTavern.getContext();

import { getGroupPastChats } from '../../../group-chats.js';
import { getPastCharacterChats, animation_duration, animation_easing } from '../../../../script.js';
import { timestampToMoment, sortMoments } from '../../../utils.js';

const extensionName = "chat-list";
const extensionFolderPath = `scripts/extensions/third-party/${extensionName}`;
import { extension_settings } from '../../../extensions.js';

import { initButtons } from './buttons.js';
import { settings } from './settings.js';

const COOLDOWN_MS = 3000;
let lastPopulateTime = 0;

async function populateChatDropdown() {
    const select = $('#chat-list-select');
    const now = Date.now();
    if (now - lastPopulateTime < COOLDOWN_MS) {
        console.log('Cooldown active, skipping populateChatDropdown');
        return;
    }
    lastPopulateTime = now;

    try {
        const context = SillyTavern.getContext();
        const chatId = getCurrentChatId();
        let chats = [];

        if (context.groupId) {
            chats = await getGroupPastChats(context.groupId);
        } else if (context.characterId !== undefined) {
            chats = await getPastCharacterChats(context.characterId);
        }

        const prettify = x => {
            x.last_mes = timestampToMoment(x.last_mes);
            x.file_name = String(x.file_name).replace('.jsonl', '');
            return x;
        };

        chats = chats.map(prettify).sort((a, b) => sortMoments(a.last_mes, b.last_mes));

        select.empty();

        select.append($('<option>', {
            value: -1,
            text: 'Select a chat...'
        }));

        for (const chat of chats) {
            const title = createChatTitle(chat);
            
            select.append($('<option>', {
                value: chat.file_name,
                text: title
            }));
        }

        const currentOption = select.find(`option[value="${chatId}"]`);
        if (currentOption.length) {
            currentOption.prop('selected', true);
        }
    } catch (error) {
        console.error('Error populating chat dropdown:', error);
    }
}

function createChatTitle(chat) {
    if (!chat || !chat.file_name) return "Unknown chat";
    
    const maxLength = 30;
    let mesNum = "NaN";
    let title = chat.file_name;
    if (title.length > maxLength) {
        title = title.substring(0, maxLength);
        const lastSpace = title.lastIndexOf(' ');
        if (lastSpace > maxLength * 0.7) {
            title = title.substring(0, lastSpace);
        }
        title += '...';
    }

    if (chat.chat_items !== undefined) {
        mesNum = `💬${chat.chat_items} - `;
    }
    
    return mesNum + title;
}

async function handleChatSelection(e) {
    const select = $(e.currentTarget);
    const selectedValue = select.val();
    if (selectedValue && selectedValue !== '-1') {
        await openChatById(selectedValue);
        setTimeout(populateChatDropdown, 100);
    }
}

async function openChatById(chatId) {
    if (!chatId) {
        return;
    }

    const context = SillyTavern.getContext();

    if (typeof openGroupChat === 'function' && context.groupId) {
        await openGroupChat(context.groupId, chatId);
        return;
    }

    if (typeof openCharacterChat === 'function' && context.characterId !== undefined) {
        await openCharacterChat(chatId);
        return;
    }
}

const events = [
    event_types.CHAT_CHANGED,
    event_types.CHAT_DELETED, 
    event_types.GROUP_CHAT_DELETED
];

events.forEach(eventName => {
    eventSource.on(eventName, () => {
        populateChatDropdown();
    });
});

jQuery(async () => {
    try {
        const index = await $.get(`${extensionFolderPath}/index.html`);
        $("body").append(index);

        const chatListSettings = await $.get(`${extensionFolderPath}/chatListSettings.html`);
        $('[name="themeToggles"]').prepend(chatListSettings);

        $(document.body).on('click', '#chat-list-select', populateChatDropdown);
        $(document.body).on('change', '#chat-list-select', handleChatSelection);

        $(document.body).on('change', '#checkbox-delMesConfirmRemove', function() { settings.delMesConfirmRemove = this.checked; saveSettingsDebounced(); });
        document.getElementById('checkbox-delMesConfirmRemove').checked = settings.delMesConfirmRemove;

        initButtons();

        console.log('Chat Dropdown List extension initialized');
    } catch (error) {
        console.error('Error initializing Chat Dropdown List extension:', error);
    }
});
