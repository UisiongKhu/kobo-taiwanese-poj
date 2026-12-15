#include "taigipoj.h"
#include <NickelHook.h>

#include <QString>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QVector>
#include <QLocale>
#include <QPointer>
#include <QVBoxLayout>
#include <QHBoxLayout>
#include <QTimer>

struct nh_info PluginInfo = {
    .name = "TaigiPOJ",
    .desc = "Taiwanese Pe̍h-ōe-jī (POJ) keyboard & font patcher",
    .uninstall_flag = DELETE_FILE_PATH,
    .uninstall_xflag = NULL,
    .failsafe_delay = 10,
};

bool isEncryptedFont(const QString &filePath) {
    QFileInfo fileInfo(filePath);
    if (!fileInfo.exists() || !fileInfo.isReadable()) {
        nh_log("Can't read font file");
        return false;
    }

    QFile file(filePath);
    if (!file.open(QIODevice::ReadOnly)) {
        nh_log("Can't read font file");
        return false;
    }

    QByteArray header = file.read(3);
    file.close();

    return (header == "QTD");
}

int pluginInit() {
    QString backupFontsPath = QStringLiteral("/mnt/onboard/.adds/taigipoj/fonts/");
    QString systemFontsPath = QStringLiteral("/usr/local/Trolltech/QtEmbedded-4.6.2-arm/lib/fonts/");
    bool patched = false;

    // Force reinstall if the install.txt file exists
    QFile installFile(QStringLiteral("/mnt/onboard/.adds/taigipoj/install.txt"));

    if (installFile.exists() || isEncryptedFont(systemFontsPath + "RakutenSansUIApp-Regular.ttf") || isEncryptedFont(systemFontsPath + "georgia.ttf")) {
        patched = true;

        // Delete install.txt file
        if (installFile.exists()) {
            installFile.remove();
        }

        QStringList filesToCopy = {
            // New
            QStringLiteral("RakutenSansUIApp-Bold.ttf"),
            QStringLiteral("RakutenSansUIApp-BoldItalic.ttf"),
            QStringLiteral("RakutenSansUIApp-Italic.ttf"),
            QStringLiteral("RakutenSansUIApp-Regular.ttf"),
            QStringLiteral("RakutenSerifApp-Bold.ttf"),
            QStringLiteral("RakutenSerifApp-BoldItalic.ttf"),
            QStringLiteral("RakutenSerifApp-Italic.ttf"),
            QStringLiteral("RakutenSerifApp-Regular.ttf"),

            // Legacy
            QStringLiteral("Avenir-Bold.ttf"),
            QStringLiteral("Avenir-BoldItalic.ttf"),
            QStringLiteral("Avenir-Italic.ttf"),
            QStringLiteral("Avenir.ttf"),
            QStringLiteral("georgia.ttf"),
            QStringLiteral("georgiab.ttf"),
            QStringLiteral("georgiai.ttf"),
            QStringLiteral("georgiaz.ttf"),
        };

        // Copy fonts
        for (const QString& fileName : filesToCopy) {
            QString src = backupFontsPath + fileName;
            QString dst = systemFontsPath + fileName;

            // Only copy if both source and target fonts exist
            QFile srcFile(src);
            QFile dstFile(dst);
            if (!srcFile.exists() || !dstFile.exists()) {
                continue;
            }

            // Remove old font
            if (!dstFile.remove()) {
                nh_log("Can't delete font");
                continue;
            }

            // Copy over
            srcFile.copy(dst);
        }
    } else {
        nh_log("System fonts already patched or not found");
    }

    if (patched && ConfirmationDialogFactory_showOKDialog) {
        QTimer::singleShot(5000, []() {
            // Use basic Latin-1 text because newly copied POJ fonts take effect after reboot
            ConfirmationDialogFactory_showOKDialog(
                QStringLiteral("Kobo Tâi-gí (POJ)"),
                QStringLiteral("POJ fonts updated. Please restart your Kobo to finish setup.")
            );
        });
    }

    return 0;
}

bool pluginUninstall() {
    return true;
}

struct nh_hook PluginHook[] = {
    {
        .sym      = "_ZN24SearchKeyboardController13popupKeyboardEP10VirtualKey7QVectorI17KeyboardLayoutRowE",
        .sym_new  = "hook_SearchKeyboardController_popupKeyboard",
        .lib      = "libnickel.so.1.0.0",
        .out      = nh_symoutptr(SearchKeyboardController_popupKeyboard),
        .desc     = "SearchKeyboardController::popupKeyboard()",
        .optional = true,
    },
    {
        .sym      = "_ZN23PopupKeyboardControllerC1EP26ExtendedKeyboardControllerP15VirtualKeyboard7QVectorI17KeyboardLayoutRowE",
        .sym_new  = "hook_PopupKeyboardController_constructor",
        .lib      = "libnickel.so.1.0.0",
        .out      = nh_symoutptr(PopupKeyboardController_constructor),
        .desc     = "PopupKeyboardController::constructor()",
        .optional = true,
    },
    // Taiwanese POJ date & time hooks for QLocale ('to' -> POJ)
    {
        .sym      = "_ZNK7QLocale7dayNameEiNS_10FormatTypeE",
        .sym_new  = "hook_QLocale_dayName",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_dayName),
        .desc     = "QLocale::dayName()",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale17standaloneDayNameEiNS_10FormatTypeE",
        .sym_new  = "hook_QLocale_standaloneDayName",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_standaloneDayName),
        .desc     = "QLocale::standaloneDayName()",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale9monthNameEiNS_10FormatTypeE",
        .sym_new  = "hook_QLocale_monthName",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_monthName),
        .desc     = "QLocale::monthName()",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale19standaloneMonthNameEiNS_10FormatTypeE",
        .sym_new  = "hook_QLocale_standaloneMonthName",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_standaloneMonthName),
        .desc     = "QLocale::standaloneMonthName()",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale6amTextEv",
        .sym_new  = "hook_QLocale_amText",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_amText),
        .desc     = "QLocale::amText()",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale6pmTextEv",
        .sym_new  = "hook_QLocale_pmText",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_pmText),
        .desc     = "QLocale::pmText()",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale10dateFormatENS_10FormatTypeE",
        .sym_new  = "hook_QLocale_dateFormat",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_dateFormat),
        .desc     = "QLocale::dateFormat()",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale10timeFormatENS_10FormatTypeE",
        .sym_new  = "hook_QLocale_timeFormat",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_timeFormat),
        .desc     = "QLocale::timeFormat()",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale14dateTimeFormatENS_10FormatTypeE",
        .sym_new  = "hook_QLocale_dateTimeFormat",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_dateTimeFormat),
        .desc     = "QLocale::dateTimeFormat()",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale8toStringERK5QDateNS_10FormatTypeE",
        .sym_new  = "hook_QLocale_toString_Date_Fmt",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_toString_Date_Fmt),
        .desc     = "QLocale::toString(QDate, FormatType)",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale8toStringERK5QDateRK7QString",
        .sym_new  = "hook_QLocale_toString_Date_Str",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_toString_Date_Str),
        .desc     = "QLocale::toString(QDate, QString)",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale8toStringERK5QTimeNS_10FormatTypeE",
        .sym_new  = "hook_QLocale_toString_Time_Fmt",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_toString_Time_Fmt),
        .desc     = "QLocale::toString(QTime, FormatType)",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale8toStringERK5QTimeRK7QString",
        .sym_new  = "hook_QLocale_toString_Time_Str",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_toString_Time_Str),
        .desc     = "QLocale::toString(QTime, QString)",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale8toStringERK9QDateTimeNS_10FormatTypeE",
        .sym_new  = "hook_QLocale_toString_DateTime_Fmt",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_toString_DateTime_Fmt),
        .desc     = "QLocale::toString(QDateTime, FormatType)",
        .optional = true,
    },
    {
        .sym      = "_ZNK7QLocale8toStringERK9QDateTimeRK7QString",
        .sym_new  = "hook_QLocale_toString_DateTime_Str",
        .lib      = "libQt5Core.so.5",
        .out      = nh_symoutptr(orig_QLocale_toString_DateTime_Str),
        .desc     = "QLocale::toString(QDateTime, QString)",
        .optional = true,
    },
    {0}
};

struct nh_dlsym PluginsDlsym[] = {
    {
        .name     = "_ZNK24SearchKeyboardController6newKeyEPKcii",
        .out      = nh_symoutptr(SearchKeyboardController_newKey),
        .desc     = "SearchKeyboardController::newKey()",
        .optional = true,
    },
    {
        .name     = "_ZNK10VirtualKey4textEv",
        .out      = nh_symoutptr(VirtualKey_text),
        .desc     = "VirtualKey::text()",
        .optional = true,
    },
    {
        .name     = "_ZN23PopupKeyboardController4menuEv",
        .out      = nh_symoutptr(PopupKeyboardController_menu),
        .desc     = "PopupKeyboardController::menu()",
        .optional = true,
    },
    {
        .name     = "_ZNK15VirtualKeyboard7keySizeEv",
        .out      = nh_symoutptr(VirtualKeyboard_keySize),
        .desc     = "VirtualKeyboard::keySize()",
        .optional = true,
    },
    {
        .name     = "_ZN25ConfirmationDialogFactory12showOKDialogERK7QStringS2_",
        .out      = nh_symoutptr(ConfirmationDialogFactory_showOKDialog),
        .desc     = "ConfirmationDialogFactory::showOKDialog()",
        .optional = true,
    },
    {0}
};

NickelHook(
    .init      = &pluginInit,
    .info      = &PluginInfo,
    .hook      = PluginHook,
    .dlsym     = PluginsDlsym,
    .uninstall = &pluginUninstall,
);

QPointer<QWidget> globalPopupKeyboardController = nullptr;

extern "C" __attribute__((visibility("default")))
void hook_SearchKeyboardController_popupKeyboard(SearchKeyboardController* self, VirtualKey* key, QVector<KeyboardLayoutRow> rows) {
    // Kobo only renders the first row of keys correctly (the rest are inserted into PopupKeyboard without wrapping inside a layout)
    // To fix this, we only let Kobo render the first row, and add empty rows so the popup height is reserved.
    QVector<KeyboardLayoutRow> additionalRows;
    const QString& label = *reinterpret_cast<QString*>(VirtualKey_text(key));

    // Get custom popup keys
    if (KEYBOARD_POPUP_MAP.contains(label)) {
        // Remove old keys
        rows.clear();

        int i = -1;
        auto popupRows = KEYBOARD_POPUP_MAP.value(label);
        for (const auto& popupRow : popupRows) {
            ++i;
            KeyboardLayoutRow keysRow;

            // keyId (0xffff0000) can be the same for every key, as long as it's not from special keys
            for (const char* keyLabel : popupRow) {
                keysRow.keys.append(SearchKeyboardController_newKey(self, keyLabel, 0xffff0000, 10));
            }

            if (i == 0) {
                rows.append(keysRow);
            } else {
                // Add empty row so Kobo increases NickelTouchMenu's height
                rows.append(KeyboardLayoutRow());
                additionalRows.append(keysRow);
            }
        }
    }

    // Let Kobo setup the keys
    SearchKeyboardController_popupKeyboard(self, key, rows);

    if (additionalRows.isEmpty() || !globalPopupKeyboardController || !PopupKeyboardController_menu) {
        globalPopupKeyboardController = nullptr;
        return;
    }

    NickelTouchMenu* menu = PopupKeyboardController_menu(globalPopupKeyboardController);
    globalPopupKeyboardController = nullptr;

    PopupKeyboard* popupKeyboard = menu->findChild<PopupKeyboard*>(QString());
    if (!popupKeyboard) {
        return;
    }

    int rowsCount = additionalRows.size();
    QSize* keySize = VirtualKeyboard_keySize(popupKeyboard);
    QVBoxLayout* rootLayout = qobject_cast<QVBoxLayout*>(popupKeyboard->layout());
    // Disable layout updates
    rootLayout->setEnabled(false);
    rootLayout->setSpacing(0);

    for (int i = 0; i < rowsCount; ++i) {
        QHBoxLayout* hRow = new QHBoxLayout();
        hRow->setContentsMargins(0, 0, 0, 0);
        hRow->setSpacing(0);

        // Add every key in this row to the horizontal layout
        const QVector<VirtualKey*>& keys = additionalRows[i].keys;
        for (VirtualKey* k : keys) {
            k->setContentsMargins(0, 0, 0, 0);
            k->setFixedSize(*keySize);

            hRow->addWidget(k);
        }

        rootLayout->addLayout(hRow);
    }

    // Enable layout updates again
    rootLayout->setEnabled(true);
    // Increase popup's height
    popupKeyboard->setFixedSize(popupKeyboard->width(), popupKeyboard->height() * (1 + rowsCount));
};

extern "C" __attribute__((visibility("default")))
void hook_PopupKeyboardController_constructor(PopupKeyboardController* self, QWidget* parent, VirtualKeyboard* keyboard, QVector<KeyboardLayoutRow> rows) {
    PopupKeyboardController_constructor(self, parent, keyboard, rows);
    // Save PopupKeyboardController instance so it can be used in SearchKeyboardController_popupKeyboard
    globalPopupKeyboardController = self;
}

// ---------- Taiwanese POJ Date & Time Formatting (locale == 'to') ----------

namespace {

inline bool isPojLocale(const QLocale* self) {
    return self && self->language() == QLocale::Tongan;
}

QString pojDayName(int day) {
    switch (day) {
        case 1: return QString::fromUtf8("p\xC3\xA0i 1");      // pài 1
        case 2: return QString::fromUtf8("p\xC3\xA0i 2");      // pài 2
        case 3: return QString::fromUtf8("p\xC3\xA0i 3");      // pài 3
        case 4: return QString::fromUtf8("p\xC3\xA0i 4");      // pài 4
        case 5: return QString::fromUtf8("p\xC3\xA0i 5");      // pài 5
        case 6: return QString::fromUtf8("p\xC3\xA0i 6");      // pài 6
        case 7: return QString::fromUtf8("l\xC3\xA9 p\xC3\xA0i"); // lé pài
        default: return QString();
    }
}

QString pojMonthName(int month) {
    if (month < 1 || month > 12) return QString();
    return QString::number(month) + QString::fromUtf8(" goe\xCC\x8Dh"); // N goe̍h
}

QString pojAmText() {
    return QString::fromUtf8("t\xC3\xA9ng po\xCD\x98"); // téng po͘
}

QString pojPmText() {
    return QString::fromUtf8("e po\xCD\x98"); // e po͘
}

QString pojDateFormat(QLocale::FormatType format) {
    if (format == QLocale::LongFormat) {
        return QString::fromUtf8("yyyy' n\xC3\xAE 'M' goe\xCC\x8Dh 'd' ('dddd')'");
    }
    return QStringLiteral("yyyy/M/d");
}

QString pojTimeFormat(QLocale::FormatType format) {
    if (format == QLocale::LongFormat) {
        return QStringLiteral("h:mm:ss ap");
    }
    return QStringLiteral("h:mm ap");
}

QString pojDateTimeFormat(QLocale::FormatType format) {
    if (format == QLocale::LongFormat) {
        return QString::fromUtf8("yyyy' n\xC3\xAE 'M' goe\xCC\x8Dh 'd' ('dddd') 'h:mm:ss ap");
    }
    return QString::fromUtf8("yyyy' n\xC3\xAE 'M' goe\xCC\x8Dh 'd' ('dddd') 'h:mm ap");
}

bool formatHasAmPm(const QString& fmt) {
    bool inQuote = false;
    for (int i = 0; i < fmt.size(); ++i) {
        QChar ch = fmt.at(i);
        if (ch == QLatin1Char('\'')) {
            inQuote = !inQuote;
            continue;
        }
        if (!inQuote && (ch == QLatin1Char('a') || ch == QLatin1Char('A'))) {
            return true;
        }
    }
    return false;
}

QString pojDayOfMonth(int day) {
    if (day >= 1 && day <= 10) {
        return QStringLiteral("chhe ") + QString::number(day);
    }
    return QString::number(day);
}

QString formatPojDateTime(const QDate& date, const QTime& time, const QString& fmt) {
    const bool hasDate = date.isValid();
    const bool hasTime = time.isValid();
    const bool use12Hour = hasTime && formatHasAmPm(fmt);
    const bool useChheDay =
        hasDate && (fmt.contains(QString::fromUtf8("goe\xCC\x8Dh")) || fmt.contains(QLatin1String("MMM")));

    QString out;
    out.reserve(fmt.size() + 20);

    int i = 0;
    const int n = fmt.size();
    while (i < n) {
        QChar ch = fmt.at(i);
        if (ch == QLatin1Char('\'')) {
            if (i + 1 < n && fmt.at(i + 1) == QLatin1Char('\'')) {
                out.append(QLatin1Char('\''));
                i += 2;
                continue;
            }
            ++i;
            while (i < n) {
                if (fmt.at(i) == QLatin1Char('\'')) {
                    if (i + 1 < n && fmt.at(i + 1) == QLatin1Char('\'')) {
                        out.append(QLatin1Char('\''));
                        i += 2;
                    } else {
                        ++i;
                        break;
                    }
                } else {
                    out.append(fmt.at(i));
                    ++i;
                }
            }
            continue;
        }

        int run = 1;
        while (i + run < n && fmt.at(i + run) == ch) {
            ++run;
        }

        if (hasDate && ch == QLatin1Char('y')) {
            if (run >= 4) {
                out.append(QString::number(date.year()).rightJustified(4, QLatin1Char('0')));
                i += 4;
            } else if (run >= 2) {
                out.append(QString::number(date.year() % 100).rightJustified(2, QLatin1Char('0')));
                i += 2;
            } else {
                out.append(ch);
                ++i;
            }
        } else if (hasDate && ch == QLatin1Char('M')) {
            if (run >= 4) {
                out.append(pojMonthName(date.month()));
                i += 4;
            } else if (run == 3) {
                out.append(pojMonthName(date.month()));
                i += 3;
            } else if (run == 2) {
                out.append(QString::number(date.month()).rightJustified(2, QLatin1Char('0')));
                i += 2;
            } else {
                out.append(QString::number(date.month()));
                ++i;
            }
        } else if (hasDate && ch == QLatin1Char('d')) {
            if (run >= 4) {
                out.append(pojDayName(date.dayOfWeek()));
                i += 4;
            } else if (run == 3) {
                out.append(pojDayName(date.dayOfWeek()));
                i += 3;
            } else if (run == 2) {
                if (useChheDay) {
                    out.append(pojDayOfMonth(date.day()));
                } else {
                    out.append(QString::number(date.day()).rightJustified(2, QLatin1Char('0')));
                }
                i += 2;
            } else {
                if (useChheDay) {
                    out.append(pojDayOfMonth(date.day()));
                } else {
                    out.append(QString::number(date.day()));
                }
                ++i;
            }
        } else if (hasTime && (ch == QLatin1Char('h') || ch == QLatin1Char('H'))) {
            int hr = time.hour();
            if (ch == QLatin1Char('h') && use12Hour) {
                hr = hr % 12;
                if (hr == 0) hr = 12;
            }
            if (run >= 2) {
                out.append(QString::number(hr).rightJustified(2, QLatin1Char('0')));
                i += 2;
            } else {
                out.append(QString::number(hr));
                ++i;
            }
        } else if (hasTime && ch == QLatin1Char('m')) {
            if (run >= 2) {
                out.append(QString::number(time.minute()).rightJustified(2, QLatin1Char('0')));
                i += 2;
            } else {
                out.append(QString::number(time.minute()));
                ++i;
            }
        } else if (hasTime && ch == QLatin1Char('s')) {
            if (run >= 2) {
                out.append(QString::number(time.second()).rightJustified(2, QLatin1Char('0')));
                i += 2;
            } else {
                out.append(QString::number(time.second()));
                ++i;
            }
        } else if (hasTime && (ch == QLatin1Char('a') || ch == QLatin1Char('A'))) {
            const bool isPm = time.hour() >= 12;
            out.append(isPm ? pojPmText() : pojAmText());
            if (i + 1 < n && (fmt.at(i + 1) == QLatin1Char('p') || fmt.at(i + 1) == QLatin1Char('P'))) {
                i += 2;
            } else {
                ++i;
            }
        } else {
            out.append(ch);
            ++i;
        }
    }

    return out;
}

} // namespace

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_dayName(const QLocale* self, int day, QLocale::FormatType type) {
    if (isPojLocale(self)) return pojDayName(day);
    return orig_QLocale_dayName(self, day, type);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_standaloneDayName(const QLocale* self, int day, QLocale::FormatType type) {
    if (isPojLocale(self)) return pojDayName(day);
    return orig_QLocale_standaloneDayName(self, day, type);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_monthName(const QLocale* self, int month, QLocale::FormatType type) {
    if (isPojLocale(self)) return pojMonthName(month);
    return orig_QLocale_monthName(self, month, type);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_standaloneMonthName(const QLocale* self, int month, QLocale::FormatType type) {
    if (isPojLocale(self)) return pojMonthName(month);
    return orig_QLocale_standaloneMonthName(self, month, type);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_amText(const QLocale* self) {
    if (isPojLocale(self)) return pojAmText();
    return orig_QLocale_amText(self);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_pmText(const QLocale* self) {
    if (isPojLocale(self)) return pojPmText();
    return orig_QLocale_pmText(self);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_dateFormat(const QLocale* self, QLocale::FormatType format) {
    if (isPojLocale(self)) return pojDateFormat(format);
    return orig_QLocale_dateFormat(self, format);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_timeFormat(const QLocale* self, QLocale::FormatType format) {
    if (isPojLocale(self)) return pojTimeFormat(format);
    return orig_QLocale_timeFormat(self, format);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_dateTimeFormat(const QLocale* self, QLocale::FormatType format) {
    if (isPojLocale(self)) return pojDateTimeFormat(format);
    return orig_QLocale_dateTimeFormat(self, format);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_toString_Date_Fmt(const QLocale* self, const QDate& date, QLocale::FormatType format) {
    if (isPojLocale(self)) {
        if (!date.isValid()) return QString();
        return formatPojDateTime(date, QTime(), pojDateFormat(format));
    }
    return orig_QLocale_toString_Date_Fmt(self, date, format);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_toString_Date_Str(const QLocale* self, const QDate& date, const QString& format) {
    if (isPojLocale(self)) {
        if (!date.isValid()) return QString();
        return formatPojDateTime(date, QTime(), format);
    }
    return orig_QLocale_toString_Date_Str(self, date, format);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_toString_Time_Fmt(const QLocale* self, const QTime& time, QLocale::FormatType format) {
    if (isPojLocale(self)) {
        if (!time.isValid()) return QString();
        return formatPojDateTime(QDate(), time, pojTimeFormat(format));
    }
    return orig_QLocale_toString_Time_Fmt(self, time, format);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_toString_Time_Str(const QLocale* self, const QTime& time, const QString& format) {
    if (isPojLocale(self)) {
        if (!time.isValid()) return QString();
        return formatPojDateTime(QDate(), time, format);
    }
    return orig_QLocale_toString_Time_Str(self, time, format);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_toString_DateTime_Fmt(const QLocale* self, const QDateTime& dateTime, QLocale::FormatType format) {
    if (isPojLocale(self)) {
        if (!dateTime.isValid()) return QString();
        return formatPojDateTime(dateTime.date(), dateTime.time(), pojDateTimeFormat(format));
    }
    return orig_QLocale_toString_DateTime_Fmt(self, dateTime, format);
}

extern "C" __attribute__((visibility("default")))
QString hook_QLocale_toString_DateTime_Str(const QLocale* self, const QDateTime& dateTime, const QString& format) {
    if (isPojLocale(self)) {
        if (!dateTime.isValid()) return QString();
        return formatPojDateTime(dateTime.date(), dateTime.time(), format);
    }
    return orig_QLocale_toString_DateTime_Str(self, dateTime, format);
}
