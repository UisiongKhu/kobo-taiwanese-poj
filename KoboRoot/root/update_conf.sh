#!/bin/sh

file="/mnt/onboard/.kobo/Kobo/Kobo eReader.conf"

# Clean up legacy 'nan' entry from ExtraLocales if present
sed -i 's/^ExtraLocales=nan$/ExtraLocales=/' "$file"
sed -i 's/\(ExtraLocales=.*\), *nan$/\1/' "$file"
sed -i 's/ExtraLocales=nan, */ExtraLocales=/' "$file"
sed -i 's/\(ExtraLocales=.*\), *nan, */\1, /' "$file"

locale="to"
searchstr="ExtraLocales="
section="ApplicationPreferences"

ret=`grep "$searchstr" "$file" | sed 's/^.*=//'`
if [ -z "$ret" ]; then
    if grep -q "^$searchstr" "$file"; then
        sed -i "s/^$searchstr.*/$searchstr$locale/" "$file"
    else
        sed -i "/\[$section\]/a $searchstr$locale" "$file"
    fi
else
    if [ "${ret#*$locale}" = "$ret" ]; then
        sed -i "s/\($searchstr.*\)/\1, $locale/" "$file"
    fi
fi

curlocale="to"
searchstr="CurrentLocale="
section="ApplicationPreferences"

ret=`grep "$section" "$file"`
if [ -z "$ret" ]; then
    echo "" >> "$file"
    echo "[$section]" >> "$file"
fi

ret=`grep "$searchstr" "$file" | sed 's/^.*=//'`

if [ -z "$ret" ]; then
    if grep -q "^$searchstr" "$file"; then
        sed -i "s/^$searchstr.*/$searchstr$curlocale/" "$file"
    else
        sed -i "/\[$section\]/a $searchstr$curlocale" "$file"
    fi
else
    if [ "${ret%$curlocale}" = "$ret" ]; then
        sed -i "s/\($searchstr\)\(.*\)/\1$curlocale/" "$file"
    fi
fi

rm /etc/udev/rules.d/update_conf.rules
rm /root/update_conf.sh
