import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  ScrollView,
  TextInput,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';

import { HEIGHT, WIDTH } from '../../../utils/responsive';
import { FONT } from '../../../theme/fonts';
import Colors from '../../../constants/colors';
import ScreenHeader from '../../../components/ScreenHeader';
import SearchHeader from '../../../components/SearchHeader';
import Location from '../../../assets/svgs/LocationIcon.svg';
import DownArrow from '../../../assets/svgs/downArrow.svg';
import SuitCaseIcon from '../../../assets/svgs/suitcaseIcon.svg';
import { IMG_URL } from '../../../apis/ApiManager';
import ApiManager from '../../../apis/ApiManager';
import { useSelector } from 'react-redux';
import { useEffect } from 'react';
import ScreenWrapper from '../../../utils/screenWrapper';
import LoadingImage from '../../../components/LoadingImage';
import { useCitySearch } from '../../../hooks/useCitySearch';

type ProfessionalListRouteParams = {
  type?: string;
  title?: string;
  city?: string;
  search?: string;
};

type Professional = {
  _id: string;
  firstName?: string;
  lastName?: string;
  experience?: string | number;
  city?: string;
  location?: string;
  image?: string;
  userType?: string;
};

const ProfessionalListScreen = () => {
  const navigation = useNavigation();
  const route =
    useRoute<
      RouteProp<
        { ProfessionalList: ProfessionalListRouteParams },
        'ProfessionalList'
      >
    >();

  const type = route?.params?.type;
  const title = route?.params?.title;
  const city = route?.params?.city;
  // const professionals = route?.params?.professionals || [];

  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState(
    typeof city === 'string' &&
      city.trim() &&
      city.trim().toLowerCase() !== 'all cities'
      ? city.trim()
      : 'All Cities',
  );
  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const {
    cities: searchedCities,
    loading: citySearchLoading,
    error: citySearchError,
  } = useCitySearch(citySearch);

  const token = useSelector((state: any) => state.auth.userToken);

  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSelectedCity(
      typeof city === 'string' &&
        city.trim() &&
        city.trim().toLowerCase() !== 'all cities'
        ? city.trim()
        : 'All Cities',
    );
  }, [city]);

  useEffect(() => {
    if (route?.params?.search) {
      setSearch(route.params.search);
    }
  }, [route?.params?.search]);

  const openCityPicker = () => {
    setCitySearch('');
    setCityPickerVisible(true);
  };
  const closeCityPicker = () => {
    setCityPickerVisible(false);
    setCitySearch('');
  };

  const finalList = professionals.filter(item => {
    const searchText = search.toLowerCase();

    const fullName = `${item?.firstName || ''} ${
      item?.lastName || ''
    }`.toLowerCase();
    const experience = String(item?.experience || '').toLowerCase();
    const location = String(item?.city || item?.location || '').toLowerCase();

    const matchesSearch =
      fullName.includes(searchText) ||
      experience.includes(searchText) ||
      location.includes(searchText);
    const matchesCity =
      selectedCity.trim().toLowerCase() === 'all cities' ||
      String(item?.city || '')
        .trim()
        .toLowerCase() === selectedCity.trim().toLowerCase();

    return matchesSearch && matchesCity;
  });

  const fetchProfessionals = useCallback(async () => {
    try {
      setLoading(true);

      const apiType = type ? type : 'all'; // fallback

      const response = await ApiManager.getProfessionals(apiType, token);

      if (response?.data?.status === 'success') {
        const nextProfessionals = Array.isArray(response.data.data)
          ? response.data.data
          : [];
        setProfessionals(nextProfessionals);
        console.log('Fetched professionals:', nextProfessionals.length);
      }
    } catch (error) {
      console.log('Error fetching professionals:', error);
    } finally {
      setLoading(false);
    }
  }, [token, type]);

  useEffect(() => {
    fetchProfessionals();
  }, [fetchProfessionals]);

  return (
    <ScreenWrapper style={styles.container}>
      <ScreenHeader
        title={
          search
            ? 'Search'
            : title
            ? title
            : type
            ? `${
                type.toLowerCase() === 'all'
                  ? 'Professionals'
                  : type.charAt(0).toUpperCase() + type.slice(1) + 's'
              }`
            : 'Professionals'
        }
        showBack
        onBackPress={() => navigation.goBack()}
      />
      <SearchHeader
        value={search}
        onChangeText={setSearch}
        placeholder="Search Professionals"
        showProfile={false}
        style={{
          borderWidth: 0.75,
          borderColor: 'grey',
          marginTop: 10,
          marginBottom: 15,
        }}
      />

      <TouchableOpacity
        style={styles.cityPicker}
        onPress={openCityPicker}
        activeOpacity={0.75}
      >
        <Location width={15} height={15} />
        <Text style={styles.cityPickerText} numberOfLines={1}>
          {selectedCity}
        </Text>
        <DownArrow width={12} height={12} />
      </TouchableOpacity>

      {/* Professionals Grid */}
      {loading ? (
        <ActivityIndicator
          size="large"
          color={Colors.primary}
          style={{ marginTop: HEIGHT(5), alignSelf: 'center' }}
        />
      ) : finalList.length === 0 ? (
        <View style={styles.noResultContainer}>
          <Text style={styles.noResultText}>
            No professionals found
            {selectedCity !== 'All Cities' ? ` in ${selectedCity}` : ''}.
          </Text>
        </View>
      ) : (
        <FlatList
          data={finalList}
          keyExtractor={item => item._id}
          numColumns={2}
          columnWrapperStyle={{ justifyContent: 'space-between' }}
          contentContainerStyle={{ paddingHorizontal: WIDTH(3) }}
          renderItem={({ item }) => {
            const hasValidImage = item.image && typeof item.image === 'string';

            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() =>
                  navigation.navigate('ProfessionalProfile', {
                    userId: item._id,
                  })
                }
              >
                <LoadingImage
                  source={
                    hasValidImage
                      ? { uri: `${IMG_URL}${item.image}` }
                      : require('../../../assets/pngs/Placeholder.png')
                  }
                  style={styles.image}
                />

                <View
                  style={{
                    backgroundColor: '#F0F0F0',
                    borderBottomRightRadius: 5,
                    borderBottomLeftRadius: 5,
                    paddingHorizontal: 10,
                  }}
                >
                  <Text
                    style={styles.name}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {item.firstName} {item.lastName}
                  </Text>

                  <Text style={styles.exp}>{item.userType?.toUpperCase()}</Text>

                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    <SuitCaseIcon width={16} height={16} />
                    <Text style={styles.exp}>{item.experience}</Text>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    <Location width={16} height={16} />
                    <Text style={styles.location}>{item.city}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <Modal
        visible={cityPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={closeCityPicker}
      >
        <View style={styles.cityModalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeCityPicker}
          />
          <View style={styles.cityModal}>
            <Text style={styles.cityModalTitle}>Select City</Text>
            <TextInput
              style={styles.citySearchInput}
              value={citySearch}
              onChangeText={setCitySearch}
              placeholder="Search cities"
              placeholderTextColor="#888"
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="search"
            />
            {citySearchLoading && (
              <ActivityIndicator
                style={styles.citySearchIndicator}
                size="small"
                color={Colors.primary}
              />
            )}
            {!!citySearchError && (
              <Text style={styles.citySearchMessage}>{citySearchError}</Text>
            )}
            <ScrollView
              style={styles.cityOptions}
              showsVerticalScrollIndicator={false}
            >
              <TouchableOpacity
                style={[
                  styles.cityOption,
                  selectedCity.toLowerCase() === 'all cities' &&
                    styles.selectedCityOption,
                ]}
                onPress={() => {
                  setSelectedCity('All Cities');
                  closeCityPicker();
                }}
              >
                <Text
                  style={[
                    styles.cityOptionText,
                    selectedCity.toLowerCase() === 'all cities' &&
                      styles.selectedCityOptionText,
                  ]}
                >
                  All Cities
                </Text>
              </TouchableOpacity>
              {citySearch.trim().length >= 2 &&
                !citySearchLoading &&
                !citySearchError &&
                searchedCities.length === 0 && (
                  <>
                    <Text style={styles.citySearchMessage}>Data not found</Text>
                    <TouchableOpacity
                      style={styles.cityOption}
                      onPress={() => {
                        setSelectedCity(citySearch.trim());
                        closeCityPicker();
                      }}
                    >
                      <Text style={styles.cityOptionText}>
                        Use "{citySearch.trim()}"
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              {searchedCities.map(option => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.cityOption,
                    option.toLowerCase() === selectedCity.toLowerCase() &&
                      styles.selectedCityOption,
                  ]}
                  onPress={() => {
                    setSelectedCity(option);
                    closeCityPicker();
                  }}
                >
                  <Text
                    style={[
                      styles.cityOptionText,
                      option.toLowerCase() === selectedCity.toLowerCase() &&
                        styles.selectedCityOptionText,
                    ]}
                  >
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
};

export default ProfessionalListScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  cityPicker: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: WIDTH(60),
    marginHorizontal: WIDTH(4),
    marginBottom: HEIGHT(1),
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F2F2F2',
  },
  cityPickerText: {
    flexShrink: 1,
    color: '#222',
    fontFamily: FONT.POPPINS_MEDIUM,
    fontSize: 12,
  },
  cityModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  cityModal: {
    width: '84%',
    maxHeight: '70%',
    borderRadius: 16,
    padding: 18,
    backgroundColor: '#FFFFFF',
    elevation: 8,
  },
  cityModalTitle: {
    marginBottom: 10,
    color: '#222',
    fontSize: 17,
    fontFamily: FONT.POPPINS_SEMIBOLD,
  },
  citySearchInput: {
    height: 44,
    marginBottom: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 8,
    color: '#333',
    fontFamily: FONT.POPPINS_REGULAR,
  },
  citySearchIndicator: {
    marginBottom: 10,
  },
  citySearchMessage: {
    paddingVertical: 8,
    color: '#777',
    fontSize: 13,
    fontFamily: FONT.POPPINS_REGULAR,
  },
  cityOptions: {
    flexGrow: 0,
  },
  cityOption: {
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  selectedCityOption: {
    backgroundColor: '#F2FAF4',
  },
  cityOptionText: {
    color: '#333',
    fontSize: 14,
    fontFamily: FONT.POPPINS_REGULAR,
  },
  selectedCityOptionText: {
    color: Colors.primary,
    fontFamily: FONT.POPPINS_SEMIBOLD,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerTitle: {
    fontSize: 20,
    fontFamily: FONT.POPPINS_SEMIBOLD,
    marginLeft: WIDTH(3),
  },

  searchBox: {
    marginHorizontal: WIDTH(4),
    marginVertical: HEIGHT(1),
    backgroundColor: '#F2F2F2',
    borderRadius: 5,
    paddingHorizontal: 15,
  },

  searchInput: {
    height: 45,
    fontFamily: FONT.POPPINS_REGULAR,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 5,
    padding: 8,
    marginBottom: HEIGHT(0.2),
    width: '50%',
  },

  image: {
    width: '100%',
    height: HEIGHT(18),
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },

  name: {
    marginTop: 6,
    fontFamily: FONT.POPPINS_MEDIUM,
    fontSize: 15,
  },

  exp: {
    fontSize: 12,
    fontFamily: FONT.POPPINS_REGULAR,
  },

  location: {
    fontSize: 12,
    fontFamily: FONT.POPPINS_REGULAR,
  },
  noResultContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: HEIGHT(10),
  },
  noResultText: {
    fontSize: 16,
    fontFamily: FONT.POPPINS_MEDIUM,
    color: '#777',
  },
});
