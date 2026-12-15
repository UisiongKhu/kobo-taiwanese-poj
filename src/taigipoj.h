#pragma once

#include <QWidget>
#include <QMap>
#include <QSize>
#include <QLocale>
#include <QDate>
#include <QTime>
#include <QDateTime>
#include <vector>

#ifndef DELETE_FILE_PATH
	#define DELETE_FILE_PATH "/mnt/onboard/.adds/taigipoj/uninstall.txt"
#endif

typedef QWidget VirtualKey;
typedef QWidget VirtualKeyboard;
typedef VirtualKeyboard PopupKeyboard;
typedef QWidget NickelTouchMenu;
typedef QWidget SearchKeyboardController;
typedef QWidget PopupKeyboardController;

struct KeyboardLayoutRow {
    QVector<VirtualKey*> keys;
    float leftSpacer = 0;
    float rightSpacer = 0;
};

void (*SearchKeyboardController_popupKeyboard)(SearchKeyboardController* self, VirtualKey* key, QVector<KeyboardLayoutRow> rows);
void (*PopupKeyboardController_constructor)(PopupKeyboardController* self, QWidget* parent, VirtualKeyboard* keyboard, QVector<KeyboardLayoutRow> rows);
VirtualKey* (*SearchKeyboardController_newKey)(SearchKeyboardController* self, const char* label, int keyId, int weight);
NickelTouchMenu* (*PopupKeyboardController_menu)(PopupKeyboardController* self);
int (*VirtualKey_text)(VirtualKey* self);
QSize* (*VirtualKeyboard_keySize)(VirtualKeyboard* self);
void (*ConfirmationDialogFactory_showOKDialog)(const QString& title, const QString& body);

// QLocale hooks for Taiwanese POJ date & time formatting (when locale == 'to')
QString (*orig_QLocale_dayName)(const QLocale* self, int day, QLocale::FormatType type);
QString (*orig_QLocale_standaloneDayName)(const QLocale* self, int day, QLocale::FormatType type);
QString (*orig_QLocale_monthName)(const QLocale* self, int month, QLocale::FormatType type);
QString (*orig_QLocale_standaloneMonthName)(const QLocale* self, int month, QLocale::FormatType type);
QString (*orig_QLocale_amText)(const QLocale* self);
QString (*orig_QLocale_pmText)(const QLocale* self);
QString (*orig_QLocale_dateFormat)(const QLocale* self, QLocale::FormatType format);
QString (*orig_QLocale_timeFormat)(const QLocale* self, QLocale::FormatType format);
QString (*orig_QLocale_dateTimeFormat)(const QLocale* self, QLocale::FormatType format);
QString (*orig_QLocale_toString_Date_Fmt)(const QLocale* self, const QDate& date, QLocale::FormatType format);
QString (*orig_QLocale_toString_Date_Str)(const QLocale* self, const QDate& date, const QString& format);
QString (*orig_QLocale_toString_Time_Fmt)(const QLocale* self, const QTime& time, QLocale::FormatType format);
QString (*orig_QLocale_toString_Time_Str)(const QLocale* self, const QTime& time, const QString& format);
QString (*orig_QLocale_toString_DateTime_Fmt)(const QLocale* self, const QDateTime& dateTime, QLocale::FormatType format);
QString (*orig_QLocale_toString_DateTime_Str)(const QLocale* self, const QDateTime& dateTime, const QString& format);

using KeyRow = std::vector<const char*>;
using KeyRows = std::vector<KeyRow>;

// Pe̍h-ōe-jī (POJ) long-press popup keys (tones 2, 3, 5, 7, 8, 9 + o͘ + ⁿ)
const QMap<QString, KeyRows> KEYBOARD_POPUP_MAP = {
	// A
	{"a", {
		{"á", "à", "â", "ā", "a\u030D", "ă"},
	}},
	{"A", {
		{"Á", "À", "Â", "Ā", "A\u030D", "Ă"},
	}},

	// E
	{"e", {
		{"é", "è", "ê", "ē", "e\u030D", "ĕ"},
	}},
	{"E", {
		{"É", "È", "Ê", "Ē", "E\u030D", "Ĕ"},
	}},

	// I
	{"i", {
		{"í", "ì", "î", "ī", "i\u030D", "ĭ"},
	}},
	{"I", {
		{"Í", "Ì", "Î", "Ī", "I\u030D", "Ĭ"},
	}},

	// O & O͘
	{"o", {
		{"ó", "ò", "ô", "ō", "o\u030D", "ŏ"},
		{"ó\u0358", "ò\u0358", "ô\u0358", "ō\u0358", "o\u030D\u0358", "o\u0358"},
	}},
	{"O", {
		{"Ó", "Ò", "Ô", "Ō", "O\u030D", "Ŏ"},
		{"Ó\u0358", "Ò\u0358", "Ô\u0358", "Ō\u0358", "O\u030D\u0358", "O\u0358"},
	}},

	// U
	{"u", {
		{"ú", "ù", "û", "ū", "u\u030D", "ŭ"},
	}},
	{"U", {
		{"Ú", "Ù", "Û", "Ū", "U\u030D", "Ŭ"},
	}},

	// M
	{"m", {
		{"ḿ", "m\u0300", "m\u0302", "m\u0304", "m\u030D"},
	}},
	{"M", {
		{"Ḿ", "M\u0300", "M\u0302", "M\u0304", "M\u030D"},
	}},

	// N & ⁿ
	{"n", {
		{"ń", "ǹ", "n\u0302", "n\u0304", "n\u030D", "ⁿ"},
	}},
	{"N", {
		{"Ń", "Ǹ", "N\u0302", "N\u0304", "N\u030D", "ⁿ"},
	}},
};
