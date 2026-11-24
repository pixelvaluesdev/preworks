import React, { useCallback, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { FONTSIZE, HEIGHT, WIDTH } from '../../utils/responsive';
import { FONT } from '../../theme/fonts';
import Colors from '../../constants/colors';
import SearchHeader from '../../components/SearchHeader';
import WhatWeDoSection from '../../components/CustomerUI/WhatWeDoSection';
import SecondaryButton from '../../components/Buttons/SecondaryBtn';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import PlusIcon from '../../assets/svgs/PlusIcon.svg';
import CustomPopup from '../../components/Popups/CustomPopup';
import { useEffect } from 'react';
import ApiManager, { IMG_URL } from '../../apis/ApiManager';
import { useDispatch, useSelector } from 'react-redux';
import HelpIcon from '../../assets/svgs/HelpUs.svg';
import { useBackExit } from '../../hooks/useBackExit';
import LocationIcon from '../../assets/svgs/LocationIcon.svg';
import DownArrow from '../../assets/svgs/downArrow.svg';
import { triggerHaptic } from '../../utils/hapticks';
import useCheckLogin from '../../hooks/useCheckLogin';
import LoadingImage from '../../components/LoadingImage';
import { setNotifications } from '../../redux/slices/notificationSlice';
import { useCitySearch } from '../../hooks/useCitySearch';

const CustomerHomeScreen = () => {
  useCheckLogin();
  const navigation = useNavigation();
  const token = useSelector((state: any) => state.auth.userToken);
  const user = useSelector(state => state.auth.user);
  const dispatch = useDispatch();

  const [helpPopupVisible, setHelpPopupVisible] = useState(false);
  const [banners, setBanners] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [professionals, setProfessionals] = useState<any[]>([]);
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const {
    cities: searchedCities,
    loading: citySearchLoading,
    error: citySearchError,
  } = useCitySearch(citySearch);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const flatListRef = useRef(null);
  const [helpLoading, setHelpLoading] = useState(false);
  const openingProjectRef = useRef(false);
  const [openingProject, setOpeningProject] = useState(false);

  useFocusEffect(
    useCallback(() => {
      openingProjectRef.current = false;
      setOpeningProject(false);
    }, []),
  );

  const handlePostProject = () => {
    if (openingProjectRef.current) return;

    openingProjectRef.current = true;
    setOpeningProject(true);
    navigation.navigate('AddProjectInformation');
  };

  useEffect(() => {
    console.log(token, 'Tokennnn here');
    if (token) {
      fetchBanners();
    }
  }, [token]);

  const fetchBanners = async () => {
    try {
      const response = await ApiManager.getBanners(token);

      if (response?.data?.status === 'success') {
        const bannerData = response.data.data || [];
        bannerData.forEach((banner: any) => {
          if (banner?.image) {
            Image.prefetch(`${IMG_URL}${banner.image}`);
          }
        });
        setBanners(bannerData);
      }
    } catch (error) {
      console.log('Banner error', error);
    }
  };

  useBackExit();

  const fetchProfessionals = useCallback(async () => {
    try {
      const response = await ApiManager.getProfessionals('all', token);

      if (response?.data?.status === 'success') {
        const professionalData = Array.isArray(response.data.data)
          ? response.data.data
          : [];
        setProfessionals(professionalData);
        console.log('Professionals fetched:', professionalData);
      }
    } catch (error) {
      console.log('Error fetching professionals:', error);
    }
  }, [token]);

  const openCityPicker = () => {
    setCitySearch('');
    setCityPickerVisible(true);
  };
  const closeCityPicker = () => {
    setCityPickerVisible(false);
    setCitySearch('');
  };

  const filteredProfessionals =
    selectedCity === 'All Cities'
      ? professionals
      : professionals.filter(
          professional =>
            typeof professional?.city === 'string' &&
            professional.city.trim().toLowerCase() ===
              selectedCity.toLowerCase(),
        );

  useFocusEffect(
    useCallback(() => {
      if (token) {
        fetchProfessionals();
      }
    }, [fetchProfessionals, token]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchProfessionals(), fetchNotifications()]);
    } finally {
      setRefreshing(false);
    }
  };

  const fetchNotifications = async () => {
    if (!user?._id || !token) return;

    try {
      const response = await ApiManager.getNotifications(user._id, token);
      if (response?.data?.status === 'success') {
        dispatch(setNotifications(response.data.data || []));
      }
    } catch (error) {
      console.log('Error refreshing notifications:', error);
    }
  };

  const handleHelpRequest = async () => {
    try {
      setHelpLoading(true);

      const body = {
        id: user?._id,
        type: 'help',
      };

      const res = await ApiManager.helpRequest(body, token);

      if (res?.data?.status === 'success') {
        setHelpPopupVisible(false);
        navigation.navigate('HelpRequestSuccess');
      }
    } catch (error: any) {
      console.log('Help request error:', error);
    } finally {
      setHelpLoading(false);
    }
  };

  useEffect(() => {
    if (banners.length === 0) return;

    const interval = setInterval(() => {
      let nextIndex = currentIndex + 1;

      if (nextIndex >= banners.length) {
        nextIndex = 0;
      }

      flatListRef.current?.scrollToIndex({
        index: nextIndex,
        animated: true,
      });

      setCurrentIndex(nextIndex);
    }, 8000);

    return () => clearInterval(interval);
  }, [currentIndex, banners]);

  return (
    <View style={{ flex: 1 }}>
      <View>
        {/* Search Bar */}
        <SearchHeader
          value={search}
          onChangeText={setSearch}
          editable={false}
          onPress={() => {
            navigation.navigate('ProfessionalList', {
              search: search,
            });
          }}
          containerStyle={styles.searchHeader}
          onProfilePress={() =>
            navigation.navigate('ProfileScreen', {
              userId: user?._id,
            })
          }
          placeholder="What are you looking for ?"
        />

        <TouchableOpacity
          style={styles.helpButtonFixed}
          onPress={() => {
            triggerHaptic('impactHeavy');
            setHelpPopupVisible(true);
          }}
        >
          <View style={styles.helpIconCircle}>
            <HelpIcon />
          </View>
          <Text style={styles.helpText}>Need help?</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
            titleColor={Colors.primary}
            progressViewOffset={HEIGHT(16)}
          />
        }
      >
        {/* Banner Section */}
        <View style={styles.banner}>
          <FlatList
            ref={flatListRef}
            data={banners}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item: any) => item._id}
            onMomentumScrollEnd={e => {
              const index = Math.round(
                e.nativeEvent.contentOffset.x / WIDTH(100),
              );
              setCurrentIndex(index);
            }}
            renderItem={({ item }: any) => (
              <>
                <LoadingImage
                  source={{
                    uri: `${IMG_URL}${item?.image}`,
                    cache: 'force-cache',
                  }}
                  placeholderSource={require('../../assets/pngs/BannerPlaceholder.png')}
                  placeholderStyle={{ width: '100%', height: '100%' }}
                  placeholderResizeMode="cover"
                  showLoader={false}
                  style={[
                    styles.bannerImage,
                    { backgroundColor: 'transparent' },
                  ]}
                  resizeMode="cover"
                />
                {/* <View style={styles.bannerTextContainer}>
                  <Text style={styles.bannerSmall}>Your Trusted</Text>
                  <Text style={styles.bannerTitle}>Construction</Text>
                  <Text style={styles.bannerSmall}>Make Your Dream House</Text>
                </View> */}
              </>
            )}
          />

          <View style={styles.dotContainer}>
            {banners?.map((_, index) => (
              <View
                key={index}
                style={[styles.dot, currentIndex === index && styles.activeDot]}
              />
            ))}
          </View>
        </View>

        {/* What We Do */}
        <WhatWeDoSection />

        {/* Professionals */}
        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>All Professionals</Text>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <TouchableOpacity
                style={styles.cityPicker}
                onPress={openCityPicker}
                activeOpacity={0.75}
              >
                <LocationIcon width={15} height={15} />
                <Text style={styles.cityPickerText}>{selectedCity}</Text>
                <DownArrow width={12} height={12} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ProfessionalList', {
                    type: 'all',
                    city: selectedCity,
                  })
                }
              >
                <Text style={styles.seeAll}>See All</Text>
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            data={filteredProfessionals.slice(0, 5)}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) =>
              item?._id ? `${item._id}-${index}` : `professional-${index}`
            }
            renderItem={({ item }) => {
              const hasValidImage =
                item?.image && typeof item.image === 'string';

              const fullName =
                item.name ||
                `${item.firstName || ''} ${item.lastName || ''}`.trim() ||
                'No Name';

              return (
                <TouchableOpacity
                  style={styles.proCard}
                  onPress={() => {
                    if (!item?._id) {
                      console.log('Invalid professional item:', item);
                      return;
                    }

                    navigation.navigate('ProfessionalProfile', {
                      userId: item._id,
                    });
                  }}
                >
                  <LoadingImage
                    source={
                      hasValidImage
                        ? {
                            uri: `${IMG_URL}${item.image}`,
                            cache: 'force-cache',
                          }
                        : null
                    }
                    placeholderSource={require('../../assets/pngs/Placeholder.png')}
                    style={styles.proImage}
                    resizeMode="cover"
                    placeholderResizeMode="contain"
                    showLoader={hasValidImage}
                  />

                  <Text
                    style={styles.proName}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {fullName}
                  </Text>
                  <Text style={styles.proExp}>
                    {item.userType?.toUpperCase()}
                  </Text>

                  <View style={styles.locationRow}>
                    <LocationIcon width={12} height={12} />
                    <Text style={styles.proLocation}>
                      {item.city || 'No City'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              selectedCity !== 'All Cities' ? (
                <Image
                  source={require('../../assets/4.png')}
                  style={{
                    width: WIDTH(92),
                    height: HEIGHT(25),
                    marginTop: HEIGHT(2),
                    borderRadius: 10,
                  }}
                  // resizeMode="contain"
                />
              ) : null
            }
          />
        </View>

        {/* Add Project Button */}
        <SecondaryButton
          title={openingProject ? 'Opening Project...' : 'Post Your Project'}
          disabled={openingProject}
          loading={openingProject}
          style={{
            marginHorizontal: WIDTH(4),
            marginVertical: HEIGHT(2),
          }}
          textStyle={{ fontSize: 18 }}
          icon={<PlusIcon height={20} width={20} />}
          onPress={handlePostProject}
        />

        <CustomPopup
          visible={helpPopupVisible}
          message="Are you sure you want to create a help request?"
          buttons={[
            {
              label: 'No, leave it.',
              onPress: () => setHelpPopupVisible(false),
            },
            {
              label: helpLoading ? 'Creating...' : 'Yes, Create',
              type: 'primary',
              onPress: () => {
                handleHelpRequest();
              },
            },
          ]}
        />
      </ScrollView>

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
                  selectedCity === 'All Cities' && styles.selectedCityOption,
                ]}
                onPress={() => {
                  setSelectedCity('All Cities');
                  closeCityPicker();
                }}
              >
                <Text
                  style={[
                    styles.cityOptionText,
                    selectedCity === 'All Cities' &&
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
              {searchedCities.map(city => (
                <TouchableOpacity
                  key={city}
                  style={[
                    styles.cityOption,
                    city === selectedCity && styles.selectedCityOption,
                  ]}
                  onPress={() => {
                    setSelectedCity(city);
                    closeCityPicker();
                  }}
                >
                  <Text
                    style={[
                      styles.cityOptionText,
                      city === selectedCity && styles.selectedCityOptionText,
                    ]}
                  >
                    {city}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default CustomerHomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  banner: {
    height: 360,
    width: WIDTH(100),
    position: 'relative',
  },

  bannerImage: {
    width: WIDTH(100),
    height: 360,
    position: 'relative',
  },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginTop: 50,
    marginHorizontal: 20,
    paddingHorizontal: 12,
    borderRadius: 25,
    height: 45,
  },

  searchInput: {
    marginLeft: 10,
    flex: 1,
  },

  bannerTextContainer: {
    position: 'absolute',
    top: 200,
    left: 20,
    zIndex: 10,
  },

  bannerSmall: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '400',
    fontFamily: FONT.POPPINS_REGULAR,
  },

  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontFamily: FONT.POPPINS_BOLD,
  },

  section: {
    marginTop: 20,
    paddingHorizontal: WIDTH(4),
  },

  sectionTitle: {
    fontSize: 16,
    fontFamily: FONT.POPPINS_SEMIBOLD,
  },

  cardRow: {
    flexDirection: 'row',
    marginTop: 15,
  },

  card: {
    flexDirection: 'row',
    backgroundColor: '#D8F2DF',
    padding: 12,
    borderRadius: 12,
    marginRight: 10,
    alignItems: 'center',
  },

  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  seeAll: {
    color: '#3BA56A',
    fontSize: 14,
    fontFamily: FONT.POPPINS_SEMIBOLD,
  },

  proCard: {
    width: 150,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    marginRight: 5,
    marginTop: 8,
    //borderWidth: 0.5,
    borderColor: '#c7c7c7',
  },

  proImage: {
    width: '100%',
    height: 100,
    borderRadius: 10,
  },

  proName: {
    marginTop: 5,
    fontSize: 16,
    fontFamily: FONT.POPPINS_REGULAR,
  },

  proExp: {
    fontSize: 12,
    fontFamily: FONT.POPPINS_REGULAR,
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -2,
  },

  proLocation: {
    fontSize: 12,
    fontFamily: FONT.POPPINS_REGULAR,
  },
  cityPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#B9DEC7',
    backgroundColor: '#F2FAF4',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  cityPickerText: {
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
  cityResultsMessage: {
    paddingHorizontal: WIDTH(4),
    paddingVertical: 16,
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

  addButton: {
    backgroundColor: '#3BA56A',
    marginHorizontal: 20,
    marginVertical: 30,
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  helpButton: {
    position: 'absolute',
    right: 20,
    top: 105,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    borderBottomLeftRadius: 30,
    zIndex: 10,
  },

  helpIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E5F6EC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },

  helpText: {
    color: '#FFFFFF',
    fontFamily: FONT.POPPINS_SEMIBOLD,
    fontSize: 16,
  },
  dotContainer: {
    position: 'absolute',
    bottom: 15,
    alignSelf: 'center',
    flexDirection: 'row',
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'white',
    marginHorizontal: 4,
  },

  activeDot: {
    backgroundColor: Colors.primary,
    width: 8,
  },
  searchHeader: {
    position: 'absolute',
    top: 65,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  searchHeaderFixed: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    zIndex: 100,
  },

  helpButtonFixed: {
    position: 'absolute',
    right: 20,
    top: 115,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderTopLeftRadius: 30,
    borderBottomRightRadius: 30,
    borderBottomLeftRadius: 30,
    zIndex: 100,
  },
});
