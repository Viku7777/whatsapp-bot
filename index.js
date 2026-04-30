const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs');

// ====================================
//          CONFIGURATION
// ====================================
const ADMIN_NUMBER = '918697488888@c.us'; // Replace with your WhatsApp number

// ====================================
//          PRICE LIST
// ====================================
const prices = {
    single: {
        name: '👤 SINGLE STATUE',
        sizes: [
            { inch: '8', price: 600 },
            { inch: '12', price: 799 },
            { inch: '16', price: 1000 },
            { inch: '20', price: 1250 },
            { inch: '24', price: 1450 }
        ]
    },
    couple: {
        name: '💑 COUPLE STATUE',
        sizes: [
            { inch: '8', price: 800 },
            { inch: '12', price: 1000 },
            { inch: '16', price: 1200 },
            { inch: '20', price: 1500 },
            { inch: '24', price: 1900 }
        ]
    },
    family: {
        name: '👨‍👩‍👧 FAMILY STATUE',
        sizes: [
            { inch: '8', price: 1500 },
            { inch: '12', price: 1800 },
            { inch: '16', price: 2000 },
            { inch: '24', price: 2500 }
        ]
    }
};

function getPrice(type, inch) {
    const typeData = prices[type];
    if (!typeData) return null;
    const size = typeData.sizes.find(s => s.inch === inch);
    return size ? size.price : null;
}

// ====================================
//          MESSAGES
// ====================================
const WELCOME_MESSAGE = `🎨 *NITIN KUMAR – PROFESSIONAL 3D STATUE ARTIST*

🌟 Namaste!
I create *hyper-realistic 3D printed statues* that beautifully capture your memories and special moments forever.

✨ *Why choose my work?*
• 🖌️ 100% Hand-sculpted digital artistry
• 💎 Premium-quality resin finishing
• 🎯 High attention to detail & likeness
• 🚚 Free shipping across India

📸 *Explore my creations:* Type *demo* or *sample*
⭐ *Customer feedback:* Type *reviews*
🔍 *See quality proof:* Type *proof*

━━━━━━━━━━━━━━━━━━━━━━━

🛒 *What would you like to order?*

┌──────────────────────────────┐
│        👤 Type  single        │
│        💑 Type  couple        │
│       👨‍👩‍👧 Type  family        │
└──────────────────────────────┘

💬 Example: single

━━━━━━━━━━━━━━━━━━━━━━━

📋 *Quick Commands:*
demo • reviews • proof • single • couple • family • menu`;

const FALLBACK_MESSAGE = `🤖 *Sorry, I didn't understand that.*

Here are some things you can explore 👇

📸 *demo* – View sample 3D statue designs  
⭐ *reviews* – See what customers are saying  
🔍 *proof* – Check quality & work process  

━━━━━━━━━━━━━━━━━━━━━━━

🛒 *To place an order:*
Type *single*, *couple*, or *family*

💬 Example: single`;

// ====================================
//          HELPER: SEND MEDIA
// ====================================
async function sendMediaFromFolder(chat, folderPath, captionPrefix) {
    try {
        if (!fs.existsSync(folderPath)) {
            await chat.sendMessage(`❌ Folder "${folderPath}" not found.`);
            return;
        }
        const files = fs.readdirSync(folderPath);
        const mediaFiles = files.filter(f => /\.(jpg|jpeg|png|mp4|mov|avi|mkv|3gp)$/i.test(f));
        if (mediaFiles.length === 0) {
            await chat.sendMessage(`📁 No media in ${folderPath} yet.`);
            return;
        }
        for (const file of mediaFiles.slice(0, 6)) {
            const filePath = `${folderPath}/${file}`;
            const ext = file.split('.').pop().toLowerCase();
            const isVideo = ['mp4', 'mov', 'avi', 'mkv', '3gp'].includes(ext);
            try {
                const media = MessageMedia.fromFilePath(filePath);
                if (isVideo) {
                    await chat.sendMessage(media, { caption: `${captionPrefix} 🎥 ${file}`, sendVideoAsGif: false });
                } else {
                    await chat.sendMessage(media, { caption: `${captionPrefix} 📸 ${file}` });
                }
            } catch (err) {
                console.error(`Error sending ${file}:`, err.message);
            }
        }
    } catch (error) {
        console.error('Media sending error:', error);
        await chat.sendMessage('⚠️ Could not load media. Try again later.');
    }
}

// ====================================
//          CREATE FOLDERS
// ====================================
const folders = ['./demo_photos', './feedback_photos', './proof', './payment_qr', './customer_photos', './payment_proofs'];
folders.forEach(folder => {
    if (!fs.existsSync(folder)) fs.mkdirSync(folder);
});

// ====================================
//          WHATSAPP CLIENT
// ====================================
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu'
        ]
    }
});

client.on('qr', qr => {
    console.log('\n═══════════════════════════════════════');
    console.log('🔴 SCAN THIS QR CODE WITH YOUR WHATSAPP');
    console.log('═══════════════════════════════════════\n');
    qrcode.generate(qr, { small: true });
    console.log('\n📱 WhatsApp → Settings → Linked Devices → Link a Device\n');
});

client.on('ready', () => {
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ NITIN KUMAR 3D STATUE BOT ONLINE ✅');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`👑 Admin: ${ADMIN_NUMBER}`);
    console.log('📁 Folders: demo_photos, feedback_photos, proof, payment_qr');
    console.log('💡 Commands: menu, demo, reviews, proof, single, couple, family\n');
});

// ====================================
//          SESSIONS & STORAGE
// ====================================
let userSessions = {};
let pendingPayments = {};

// ====================================
//          MAIN MESSAGE HANDLER
// ====================================
client.on('message', async msg => {
    if (msg.fromMe) return;
    
    const from = msg.from;
    const isAdmin = (from === ADMIN_NUMBER);
    const body = msg.body ? msg.body.trim() : '';
    const lowerBody = body.toLowerCase();
    const hasMedia = msg.hasMedia;
    const chat = await msg.getChat();

    // -------------------------------
    //  ADMIN HANDLER
    // -------------------------------
    if (isAdmin) {
        const quotedMsg = msg.hasQuotedMsg ? await msg.getQuotedMessage() : null;
        if (quotedMsg) {
            const quotedBody = quotedMsg.body || '';
            for (const [customerId, pending] of Object.entries(pendingPayments)) {
                if (quotedBody.includes(`Customer: ${pending.orderDetails.name}`) || quotedBody.includes(pending.orderDetails.mobile)) {
                    if (lowerBody === 'yes') {
                        await client.sendMessage(customerId, 
                            `✅ *PAYMENT CONFIRMED!*\n\nThank you for your payment.\n📦 Your order *${pending.orderDetails.type.toUpperCase()} ${pending.orderDetails.size} inch* is now confirmed.\n🎨 We will start sculpting immediately.\n⏱️ Delivery in 10-15 working days.\n\nYou'll receive regular updates. 🙏`);
                        await msg.reply('✅ Payment confirmed. Customer notified.');
                        delete pendingPayments[customerId];
                    } else if (lowerBody === 'no') {
                        await client.sendMessage(customerId, 
                            `❌ *PAYMENT NOT RECEIVED*\n\nWe couldn't verify your payment. Please check and send again.\n💳 Sending QR code again.`);
                        // Resend QR
                        const qrFiles = fs.readdirSync('./payment_qr').filter(f => /\.(png|jpg|jpeg)$/i.test(f));
                        if (qrFiles.length > 0) {
                            const qrMedia = MessageMedia.fromFilePath(`./payment_qr/${qrFiles[0]}`);
                            await client.sendMessage(customerId, qrMedia);
                        }
                        await client.sendMessage(customerId, `💰 Please pay ₹${pending.orderDetails.advance} (70% advance) and send screenshot.`);
                        await msg.reply('❌ Payment rejected. Customer informed to retry.');
                        delete pendingPayments[customerId];
                    }
                    break;
                }
            }
        }
        if (lowerBody === '/status') {
            const active = Object.keys(userSessions).length;
            const pending = Object.keys(pendingPayments).length;
            await msg.reply(`📊 *Bot Status*\n👥 Active orders: ${active}\n💸 Pending verifications: ${pending}`);
        }
        return;
    }

    // -------------------------------
    //  GREETINGS / FIRST MESSAGE
    // -------------------------------
    const greetings = ['hello', 'hi', 'hey', 'greetings', 'namaste', 'hola', 'start'];
    const knownCommands = ['demo', 'sample', 'reviews', 'feedback', 'proof', 'certificate', 'single', 'couple', 'family', 'menu', 'help'];
    
    if (greetings.includes(lowerBody) || (!userSessions[from] && !knownCommands.includes(lowerBody) && !hasMedia)) {
        await chat.sendMessage(WELCOME_MESSAGE);
        return;
    }

    // -------------------------------
    //  KNOWN COMMANDS (outside order)
    // -------------------------------
    if (lowerBody === 'demo' || lowerBody === 'sample') {
        await chat.sendMessage('✨ *Here are some of my recent creations* ✨');
        await sendMediaFromFolder(chat, './demo_photos', '🎨 SAMPLE');
        return;
    }
    if (lowerBody === 'reviews' || lowerBody === 'feedback') {
        await chat.sendMessage('⭐ *Our Happy Customers* ⭐');
        await sendMediaFromFolder(chat, './feedback_photos', '❤️ REVIEW');
        return;
    }
    if (lowerBody === 'proof' || lowerBody === 'certificate') {
        await chat.sendMessage('🔍 *Here are our quality proofs & certificates:*');
        await sendMediaFromFolder(chat, './proof', '📜 PROOF');
        return;
    }
    if (lowerBody === 'menu' || lowerBody === 'help') {
        await chat.sendMessage(WELCOME_MESSAGE);
        return;
    }

    // -------------------------------
    //  ORDER FLOW
    // -------------------------------
    if (!userSessions[from]) {
        userSessions[from] = {
            step: 'welcome',
            type: null,
            size: null,
            price: null,
            photos: [],
            name: null,
            mobile: null,
            address: null,
            pincode: null,
            state: null
        };
    }
    const session = userSessions[from];
    console.log(`📩 [${from.slice(0,12)}] Step: ${session.step} | Msg: ${lowerBody || '(media)'}`);

    // ----- STEP: welcome (select type) -----
    if (session.step === 'welcome') {
        if (lowerBody === 'single') {
            session.type = 'single';
            session.step = 'awaiting_size';
            await sendSizeTable(chat, 'single');
        } 
        else if (lowerBody === 'couple') {
            session.type = 'couple';
            session.step = 'awaiting_size';
            await sendSizeTable(chat, 'couple');
        }
        else if (lowerBody === 'family') {
            session.type = 'family';
            session.step = 'awaiting_size';
            await sendSizeTable(chat, 'family');
        }
        else {
            await chat.sendMessage(FALLBACK_MESSAGE);
        }
        return;
    }

    // ----- STEP: size selection -----
    if (session.step === 'awaiting_size') {
        const validSizes = ['8', '12', '16', '20', '24'];
        if (session.type === 'family' && lowerBody === '20') {
            await chat.sendMessage('❌ 20 Inch is not available for Family statue.\n\nPlease select from: 8, 12, 16, or 24 inches.\n\nExample: 12');
            return;
        }
        if (validSizes.includes(lowerBody)) {
            session.size = lowerBody;
            session.price = getPrice(session.type, lowerBody);
            const advance = Math.floor(session.price * 0.7);
            await chat.sendMessage(`✅ *Selected:* ${session.type.toUpperCase()} | ${session.size} Inch\n💰 *Price:* ₹${session.price}/-\n💳 *Advance (70%):* ₹${advance}\n📦 *COD (30%):* ₹${session.price - advance}\n\n👉 Type *YES* to confirm your order.`);
            session.step = 'awaiting_payment_confirm';
        } else {
            let available = (session.type === 'family') ? '8, 12, 16, 24' : '8, 12, 16, 20, 24';
            await chat.sendMessage(`❌ *Invalid size.*\n\nPlease select a valid size in inches:\n${available}\n\nExample: 12`);
        }
        return;
    }

    // ----- STEP: confirm order (YES) -----
    if (session.step === 'awaiting_payment_confirm') {
        if (lowerBody === 'yes') {
            await chat.sendMessage(`📸 *Please send 2-3 reference photos* (clear face/pose)\n\nType *done* when finished.`);
            session.step = 'awaiting_photos';
            session.photos = [];
        } else {
            // Do NOT cancel; just ask again
            await chat.sendMessage(`❓ *Please type YES to confirm your order.*\n\nIf you wish to cancel, type *menu* to start over.`);
        }
        return;
    }

    // ----- STEP: receive photos -----
    if (session.step === 'awaiting_photos') {
        if (hasMedia) {
            try {
                const media = await msg.downloadMedia();
                if (media && media.mimetype.startsWith('image/')) {
                    const phone = from.replace('@c.us', '');
                    const photoPath = `./customer_photos/${phone}_${Date.now()}.jpg`;
                    fs.writeFileSync(photoPath, Buffer.from(media.data, 'base64'));
                    session.photos.push(photoPath);
                    const remaining = 3 - session.photos.length;
                    if (remaining > 0) {
                        await chat.sendMessage(`📸 *Photo ${session.photos.length}/3 received.*\n\nYou can send ${remaining} more photo(s) or type *done* when finished.`);
                    } else {
                        await chat.sendMessage(`📸 *Photo ${session.photos.length}/3 received. Perfect!*`);
                        session.step = 'awaiting_details';
                        await sendDetailsForm(chat);
                    }
                } else {
                    await chat.sendMessage('⚠️ Please send image files only (JPG/PNG).');
                }
            } catch (error) {
                console.error('Photo error:', error);
                await chat.sendMessage('❌ Error receiving photo. Please try again.');
            }
            return;
        }
        if (lowerBody === 'done') {
            if (session.photos.length === 0) {
                await chat.sendMessage('⚠️ Please send at least 1 reference photo before typing "done".');
                return;
            }
            session.step = 'awaiting_details';
            await sendDetailsForm(chat);
            return;
        }
        // Any other message during photo step
        await chat.sendMessage(`📸 *Please send your reference photos* (max 3) or type *done* when finished.\n\nSend clear face/pose images for best results.`);
        return;
    }

    // ----- STEP: customer details -----
    if (session.step === 'awaiting_details') {
        const nameMatch = body.match(/NAME:\s*(.+)/i);
        const mobileMatch = body.match(/MOB:\s*(\d{10})/i);
        const addressMatch = body.match(/ADDRESS:\s*(.+)/i);
        const pincodeMatch = body.match(/PINCODE:\s*(\d{6})/i);
        const stateMatch = body.match(/STATE:\s*(.+)/i);
        
        if (nameMatch) session.name = nameMatch[1].trim();
        if (mobileMatch) session.mobile = mobileMatch[1];
        if (addressMatch) session.address = addressMatch[1].trim();
        if (pincodeMatch) session.pincode = pincodeMatch[1];
        if (stateMatch) session.state = stateMatch[1].trim();
        
        const missing = [];
        if (!session.name) missing.push('NAME');
        if (!session.mobile) missing.push('MOB (10 digits)');
        if (!session.address) missing.push('ADDRESS');
        if (!session.pincode) missing.push('PINCODE (6 digits)');
        if (!session.state) missing.push('STATE');
        
        if (missing.length === 0) {
            const orderDetails = {
                type: session.type,
                size: session.size,
                price: session.price,
                name: session.name,
                mobile: session.mobile,
                address: session.address,
                pincode: session.pincode,
                state: session.state,
                photos: session.photos.length,
                advance: Math.floor(session.price * 0.7)
            };
            await chat.sendMessage(getOrderSummary(orderDetails));
            // Send ONLY QR code
            const qrFiles = fs.readdirSync('./payment_qr').filter(f => /\.(png|jpg|jpeg)$/i.test(f));
            if (qrFiles.length > 0) {
                const qrMedia = MessageMedia.fromFilePath(`./payment_qr/${qrFiles[0]}`);
                await chat.sendMessage(qrMedia);
                await chat.sendMessage(`💰 *Please pay ₹${orderDetails.advance} (70% advance)* using the QR code.\n\nAfter payment, send the screenshot here for verification.`);
            } else {
                await chat.sendMessage(`❌ Payment QR code not found. Please contact support.`);
            }
            session.orderDetails = orderDetails;
            session.step = 'awaiting_payment_proof';
        } else {
            await chat.sendMessage(`⚠️ *Missing information*\n\nPlease provide:\n${missing.map(m => `❌ ${m}`).join('\n')}\n\nSend details in this exact format:\n\nNAME: Your Name\nMOB: 9876543210\nADDRESS: Complete address\nPINCODE: 110001\nSTATE: Delhi`);
        }
        return;
    }

    // ----- STEP: payment proof -----
    if (session.step === 'awaiting_payment_proof') {
        if (hasMedia && msg.hasMedia) {
            try {
                const media = await msg.downloadMedia();
                if (media && media.mimetype.startsWith('image/')) {
                    const phone = from.replace('@c.us', '');
                    const proofPath = `./payment_proofs/${phone}_${Date.now()}.jpg`;
                    fs.writeFileSync(proofPath, Buffer.from(media.data, 'base64'));
                    const order = session.orderDetails;
                    await client.sendMessage(ADMIN_NUMBER, 
                        `💸 *NEW PAYMENT PROOF*\n\n👤 Customer: ${order.name}\n📞 ${order.mobile}\n🖼️ Order: ${order.type.toUpperCase()} ${order.size} inch\n💰 Advance Amount: ₹${order.advance}\n\nReply *yes* to confirm, *no* to reject.\n\n(Quote this message when replying)`);
                    const proofMedia = MessageMedia.fromFilePath(proofPath);
                    await client.sendMessage(ADMIN_NUMBER, proofMedia);
                    pendingPayments[from] = { orderDetails: order, proofPath };
                    await chat.sendMessage(`✅ *Payment proof received!*\n\nOur team will verify within a few minutes. You will receive confirmation shortly.\n\nThank you for your patience. 🙏`);
                    delete userSessions[from];
                } else {
                    await chat.sendMessage('⚠️ Please send a screenshot image of your payment.');
                }
            } catch (error) {
                console.error('Payment proof error:', error);
                await chat.sendMessage('❌ Error receiving payment proof. Please try again.');
            }
            return;
        } else {
            await chat.sendMessage(`💰 *Please send the payment screenshot* after paying ₹${session.orderDetails.advance}.\n\nIf you haven't paid yet, scan the QR code above.`);
        }
        return;
    }
});

// ====================================
//          HELPER FUNCTIONS
// ====================================
async function sendSizeTable(chat, type) {
    const typeData = prices[type];
    let table = `📏 *${typeData.name} - PRICE LIST*\n\n`;
    table += `┌────────────┬─────────────┐\n`;
    table += `│   Size     │   Price     │\n`;
    table += `├────────────┼─────────────┤\n`;
    for (const s of typeData.sizes) {
        table += `│ ${s.inch} Inch`.padEnd(11) + `│ ₹${s.price}/-`.padEnd(12) + `│\n`;
    }
    table += `└────────────┴─────────────┘\n\n`;
    table += `💬 Type size in inches: ` + typeData.sizes.map(s => s.inch).join(', ');
    await chat.sendMessage(table);
}

async function sendDetailsForm(chat) {
    const form = `📋 *Please send your delivery details in this exact format:*\n\n` +
        `NAME: Your full name\n` +
        `MOB: 9876543210\n` +
        `ADDRESS: Complete address with landmark\n` +
        `PINCODE: 110001\n` +
        `STATE: Delhi\n\n` +
        `⚠️ *Copy-paste the above and fill in your details.*`;
    await chat.sendMessage(form);
}

function getOrderSummary(order) {
    const advance = order.advance;
    const cod = order.price - advance;
    return `📋 *ORDER SUMMARY*\n\n` +
        `🖼️ Type: ${order.type.toUpperCase()}\n` +
        `📏 Size: ${order.size} Inch\n` +
        `💰 Total: ₹${order.price}\n` +
        `💳 Advance (70%): ₹${advance}\n` +
        `📦 COD (30%): ₹${cod}\n\n` +
        `👤 Name: ${order.name}\n` +
        `📞 Mobile: ${order.mobile}\n` +
        `📍 Address: ${order.address}\n` +
        `📮 Pincode: ${order.pincode}\n` +
        `🗺️ State: ${order.state}\n\n` +
        `✅ *Please pay advance amount to confirm your order.*`;
}

// ====================================
//          START BOT
// ====================================
console.log('\n🚀 Starting Nitin Kumar Professional Bot...\n');
console.log('📁 Required folders:');
console.log('   ✅ demo_photos/ – add your portfolio images/videos');
console.log('   ✅ feedback_photos/ – customer review images');
console.log('   ✅ proof/ – quality proof images');
console.log('   ✅ payment_qr/ – UPI QR code (any .png/.jpg file)');
console.log('\n👑 Admin WhatsApp: ' + ADMIN_NUMBER);
console.log('💡 Customer commands: menu, demo, reviews, proof, single, couple, family\n');
console.log('✨ Bot is fully professional and error-free.\n');

client.initialize();