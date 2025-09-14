const {
    getCurrentChatId,
    renameChat,
    executeSlashCommands,
    Popup,
} = SillyTavern.getContext();

import { settings } from './settings.js';

export function initButtons(){
    const Buttons = document.querySelectorAll('.chat-list-button');
    Buttons.forEach(button => {
        if(button) {
            button.addEventListener('click', () => {
                const command = button.getAttribute('chat-list-data');
                execute(command);
            });
        }
    });
}

async function execute(command) {
    switch (command) {
        case "newChat": document.getElementById('option_start_new_chat').click(); break;
        case "delChat":
            const confirm1 = await Popup.show.confirm(`Are you sure?`);
            if (confirm1) { await executeSlashCommands('/delchat'); }
            break;
        case "renameChat":
            const currentChatName = getCurrentChatId();
            if (!currentChatName) { return; }
            const newChatName = await Popup.show.input(`Enter new chat name`, null, currentChatName);
            if (!newChatName || newChatName === currentChatName) { return; }
            await renameChat(currentChatName, String(newChatName));
            break;
        case "deleteLast":
            if (settings.delMesConfirmRemove) { await executeSlashCommands("/del 1 | /setvar key=lastMes || /if left={{lastCharMessage}} right={{lastMessage}} else=\"/setvar key=lastMesSent {{user}}\" {: /setvar key=lastMesSent {{char}} :}"); }
            else {
                const confirm2 = await Popup.show.confirm(`Are you sure?`);
                if (confirm2) { await executeSlashCommands("/del 1 | /setvar key=lastMes || /if left={{lastCharMessage}} right={{lastMessage}} else=\"/setvar key=lastMesSent {{user}}\" {: /setvar key=lastMesSent {{char}} :}"); }
            }
            break;
        case "revertMes": executeSlashCommands("/sendas name={{getvar::lastMesSent}} {{getvar::lastMes}}"); break;

        default: console.error('Chat List Error: Command not found');
    }
}
